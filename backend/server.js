const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
        file.mimetype === 'application/vnd.ms-excel') {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed!'), false);
    }
  }
});

// MySQL database connection
const dbConfig = {
  host: '127.0.0.1',
  user: 'root',
  password: '', // Change this to your MySQL password
  database: 'hybrid_bom_system',
  timezone: '+00:00'
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Test database connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Database connected successfully');
    connection.release();
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1);
  }
}

// Routes

// Health check
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT 1 as status');
    res.json({ 
      status: 'OK', 
      timestamp: new Date().toISOString(),
      database: 'Connected'
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'ERROR', 
      timestamp: new Date().toISOString(),
      database: 'Disconnected',
      error: error.message 
    });
  }
});

// Get all main items with BOM structure summary
app.get('/api/main-items', async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        mi.item_no,
        mi.item_name,
        mi.category,
        mi.description,
        (SELECT COUNT(*) FROM common_items) as common_items_count,
        COALESCE(spec.specific_count, 0) as specific_items_count,
        COALESCE(clients.client_count, 0) as clients_with_additions,
        ((SELECT COUNT(*) FROM common_items) + COALESCE(spec.specific_count, 0)) as base_items_total,
        COALESCE(GetBaseBOMCost(mi.item_no), 0) as base_bom_cost
      FROM main_items mi
      LEFT JOIN (
        SELECT main_item_no, COUNT(*) as specific_count 
        FROM main_item_specific_items 
        GROUP BY main_item_no
      ) spec ON mi.item_no = spec.main_item_no
      LEFT JOIN (
        SELECT main_item_no, COUNT(DISTINCT client_id) as client_count
        FROM client_additional_items
        GROUP BY main_item_no
      ) clients ON mi.item_no = clients.main_item_no
      ORDER BY mi.item_no
    `);
    
    res.json(rows);
  } catch (error) {
    console.error('Error fetching main items:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search main items by partial item number or name
app.get('/api/search/main-items', async (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query) {
      return res.json([]);
    }

    const [rows] = await pool.execute(`
      SELECT DISTINCT
        mi.id,
        mi.item_no,
        mi.item_name,
        mi.category,
        (SELECT COUNT(*) FROM common_items) as common_items,
        COALESCE(spec.specific_count, 0) as specific_items,
        COALESCE(clients.client_count, 0) as clients_count,
        ((SELECT COUNT(*) FROM common_items) + COALESCE(spec.specific_count, 0)) as base_total,
        COALESCE(GetBaseBOMCost(mi.item_no), 0) as base_cost
      FROM main_items mi
      LEFT JOIN (
        SELECT main_item_no, COUNT(*) as specific_count 
        FROM main_item_specific_items 
        GROUP BY main_item_no
      ) spec ON mi.item_no = spec.main_item_no
      LEFT JOIN (
        SELECT main_item_no, COUNT(DISTINCT client_id) as client_count
        FROM client_additional_items
        GROUP BY main_item_no
      ) clients ON mi.item_no = clients.main_item_no
      WHERE mi.item_no LIKE ? OR mi.item_name LIKE ? OR mi.category LIKE ?
      ORDER BY mi.item_no
      LIMIT 20
    `, [`%${query}%`, `%${query}%`, `%${query}%`]);

    res.json(rows);
  } catch (error) {
    console.error('Error searching main items:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get base BOM (common + specific items) for a main item
app.get('/api/main-items/:itemNo/base-bom', async (req, res) => {
  try {
    const { itemNo } = req.params;
    
    // Get main item details
    const [mainItem] = await pool.execute(
      'SELECT * FROM main_items WHERE item_no = ?',
      [itemNo]
    );

    if (mainItem.length === 0) {
      return res.status(404).json({ error: 'Main item not found' });
    }

    // Get base BOM (common + specific items)
    const [bomItems] = await pool.execute(`
      SELECT 
        'COMMON' as item_type,
        ci_common.child_item_no,
        ci_child.item_name as child_item_name,
        ci_child.description as child_description,
        ci_common.quantity,
        ci_common.item_relation,
        ci_child.standard_cost,
        (ci_common.quantity * ci_child.standard_cost) as line_total,
        ci_child.supplier,
        ci_common.is_critical,
        1 as sort_order
      FROM common_items ci_common
      JOIN child_items ci_child ON ci_common.child_item_no = ci_child.item_no
      
      UNION ALL
      
      SELECT 
        'SPECIFIC' as item_type,
        mis.child_item_no,
        ci.item_name as child_item_name,
        ci.description as child_description,
        mis.quantity,
        mis.item_relation,
        ci.standard_cost,
        (mis.quantity * ci.standard_cost) as line_total,
        ci.supplier,
        mis.is_optional as is_critical,
        2 as sort_order
      FROM main_item_specific_items mis
      JOIN child_items ci ON mis.child_item_no = ci.item_no
      WHERE mis.main_item_no = ?
      
      ORDER BY sort_order, child_item_no
    `, [itemNo]);

    // Get available clients for this main item
    const [clients] = await pool.execute(`
      SELECT DISTINCT 
        cai.client_id,
        c.client_name,
        c.contact_person,
        COUNT(cai.child_item_no) as additional_items_count,
        SUM(cai.quantity) as additional_quantity,
        SUM(cai.cost_impact) as cost_impact
      FROM client_additional_items cai
      JOIN clients c ON cai.client_id = c.client_id
      WHERE cai.main_item_no = ?
      GROUP BY cai.client_id, c.client_name, c.contact_person
      ORDER BY cai.client_id
    `, [itemNo]);

    // Calculate totals
    const baseItemsCount = bomItems.length;
    const baseTotalQuantity = bomItems.reduce((sum, item) => sum + item.quantity, 0);
    const baseTotalCost = bomItems.reduce((sum, item) => sum + parseFloat(item.line_total || 0), 0);

    const result = {
      mainItem: mainItem[0],
      baseBOM: bomItems,
      availableClients: clients,
      summary: {
        baseItemsCount,
        baseTotalQuantity,
        baseTotalCost: Math.round(baseTotalCost * 100) / 100,
        commonItemsCount: bomItems.filter(item => item.item_type === 'COMMON').length,
        specificItemsCount: bomItems.filter(item => item.item_type === 'SPECIFIC').length,
        availableClientsCount: clients.length
      }
    };

    res.json(result);
  } catch (error) {
    console.error('Error fetching base BOM:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get complete BOM (base + client additions) for specific main item and client
app.get('/api/main-items/:itemNo/clients/:clientId/complete-bom', async (req, res) => {
  try {
    const { itemNo, clientId } = req.params;
    
    // Get main item details
    const [mainItem] = await pool.execute(
      'SELECT * FROM main_items WHERE item_no = ?',
      [itemNo]
    );

    if (mainItem.length === 0) {
      return res.status(404).json({ error: 'Main item not found' });
    }

    // Get client details
    const [client] = await pool.execute(
      'SELECT * FROM clients WHERE client_id = ?',
      [clientId]
    );

    if (client.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    // Get complete BOM (base + client additions)
    const [bomItems] = await pool.execute(`
      SELECT 
        'COMMON' as item_type,
        ci_common.child_item_no,
        ci_child.item_name as child_item_name,
        ci_child.description as child_description,
        ci_common.quantity,
        ci_common.item_relation,
        ci_child.standard_cost,
        (ci_common.quantity * ci_child.standard_cost) as line_total,
        ci_child.supplier,
        ci_common.is_critical,
        '' as special_requirement,
        1 as sort_order
      FROM common_items ci_common
      JOIN child_items ci_child ON ci_common.child_item_no = ci_child.item_no
      
      UNION ALL
      
      SELECT 
        'SPECIFIC' as item_type,
        mis.child_item_no,
        ci.item_name as child_item_name,
        ci.description as child_description,
        mis.quantity,
        mis.item_relation,
        ci.standard_cost,
        (mis.quantity * ci.standard_cost) as line_total,
        ci.supplier,
        mis.is_optional as is_critical,
        mis.position as special_requirement,
        2 as sort_order
      FROM main_item_specific_items mis
      JOIN child_items ci ON mis.child_item_no = ci.item_no
      WHERE mis.main_item_no = ?
      
      UNION ALL
      
      SELECT 
        'CLIENT_ADDITIONAL' as item_type,
        cai.child_item_no,
        ci.item_name as child_item_name,
        ci.description as child_description,
        cai.quantity,
        cai.item_relation,
        ci.standard_cost,
        (cai.quantity * ci.standard_cost) as line_total,
        ci.supplier,
        FALSE as is_critical,
        cai.special_requirement,
        3 as sort_order
      FROM client_additional_items cai
      JOIN child_items ci ON cai.child_item_no = ci.item_no
      WHERE cai.main_item_no = ? AND cai.client_id = ?
      
      ORDER BY sort_order, child_item_no
    `, [itemNo, itemNo, clientId]);

    if (bomItems.length === 0) {
      return res.status(404).json({ error: 'No BOM found for this item and client combination' });
    }

    // Group items by type for better display
    const groupedBOM = {
      common: bomItems.filter(item => item.item_type === 'COMMON'),
      specific: bomItems.filter(item => item.item_type === 'SPECIFIC'),
      clientAdditional: bomItems.filter(item => item.item_type === 'CLIENT_ADDITIONAL')
    };

    // Calculate totals
    const totalItems = bomItems.length;
    const totalQuantity = bomItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalCost = bomItems.reduce((sum, item) => sum + parseFloat(item.line_total || 0), 0);

    const result = {
      mainItem: {
        ...mainItem[0],
        client_id: clientId
      },
      client: client[0],
      bomItems: bomItems,
      groupedBOM: groupedBOM,
      summary: {
        commonItems: groupedBOM.common.length,
        specificItems: groupedBOM.specific.length,
        clientAdditionalItems: groupedBOM.clientAdditional.length,
        totalItems,
        totalQuantity,
        totalCost: Math.round(totalCost * 100) / 100,
        baseItems: groupedBOM.common.length + groupedBOM.specific.length,
        baseCost: Math.round((groupedBOM.common.reduce((sum, item) => sum + parseFloat(item.line_total || 0), 0) + 
                            groupedBOM.specific.reduce((sum, item) => sum + parseFloat(item.line_total || 0), 0)) * 100) / 100,
        additionalCost: Math.round(groupedBOM.clientAdditional.reduce((sum, item) => sum + parseFloat(item.line_total || 0), 0) * 100) / 100
      }
    };

    res.json(result);
  } catch (error) {
    console.error('Error fetching complete BOM:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all clients
app.get('/api/clients', async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        c.*,
        COUNT(DISTINCT cai.main_item_no) as main_items_count,
        COUNT(cai.child_item_no) as additional_items_count,
        SUM(cai.cost_impact) as total_cost_impact
      FROM clients c
      LEFT JOIN client_additional_items cai ON c.client_id = cai.client_id
      GROUP BY c.client_id
      ORDER BY c.client_id
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching clients:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get available clients for a specific main item
app.get('/api/main-items/:itemNo/clients', async (req, res) => {
  try {
    const { itemNo } = req.params;
    
    const [clients] = await pool.execute(`
      SELECT DISTINCT 
        cai.client_id,
        c.client_name,
        c.contact_person,
        c.special_requirements,
        COUNT(cai.child_item_no) as additional_items_count,
        SUM(cai.quantity) as additional_quantity,
        SUM(cai.cost_impact) as cost_impact
      FROM client_additional_items cai
      JOIN clients c ON cai.client_id = c.client_id
      WHERE cai.main_item_no = ?
      GROUP BY cai.client_id, c.client_name, c.contact_person, c.special_requirements
      ORDER BY cai.client_id
    `, [itemNo]);

    if (clients.length === 0) {
      return res.status(404).json({ error: 'No clients found for this main item' });
    }

    // Get main item details
    const [mainItem] = await pool.execute(
      'SELECT * FROM main_items WHERE item_no = ?',
      [itemNo]
    );

    res.json({
      mainItem: mainItem[0] || null,
      availableClients: clients
    });
  } catch (error) {
    console.error('Error fetching clients for main item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add client-specific additional items
app.post('/api/main-items/:itemNo/clients/:clientId/additional-items', async (req, res) => {
  try {
    const { itemNo, clientId } = req.params;
    const { items } = req.body; // Array of {child_item_no, child_item_name, quantity, item_relation, special_requirement, cost_impact}
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Items array is required' });
    }

    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      let processedItems = 0;
      
      for (const item of items) {
        if (!item.child_item_no) {
          continue;
        }

        // Insert child item if it doesn't exist
        await connection.execute(`
          INSERT INTO child_items (item_no, item_name, description, standard_cost) 
          VALUES (?, ?, ?, ?) 
          ON DUPLICATE KEY UPDATE 
            item_name = COALESCE(VALUES(item_name), item_name),
            description = COALESCE(VALUES(description), description),
            standard_cost = COALESCE(VALUES(standard_cost), standard_cost)
        `, [
          item.child_item_no, 
          item.child_item_name || `Component ${item.child_item_no}`,
          item.description || '',
          item.standard_cost || 0
        ]);
        
        // Insert client additional item
        await connection.execute(`
          INSERT INTO client_additional_items 
          (main_item_no, client_id, child_item_no, quantity, item_relation, special_requirement, cost_impact)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE 
            quantity = VALUES(quantity),
            item_relation = VALUES(item_relation),
            special_requirement = VALUES(special_requirement),
            cost_impact = VALUES(cost_impact)
        `, [
          itemNo, 
          clientId, 
          item.child_item_no, 
          item.quantity || 1, 
          item.item_relation || 'I',
          item.special_requirement || '',
          item.cost_impact || 0
        ]);

        processedItems++;
      }
      
      await connection.commit();
      res.json({ 
        success: true, 
        message: 'Client additional items added successfully',
        processedItems
      });
      
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error adding client additional items:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload and process Excel file for client additional items
app.post('/api/upload-client-additional', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { main_item_no, client_id } = req.body;

    if (!main_item_no || !client_id) {
      return res.status(400).json({ 
        error: 'main_item_no and client_id are required' 
      });
    }

    // Read Excel file
    const workbook = XLSX.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    if (data.length === 0) {
      return res.status(400).json({ error: 'Excel file is empty' });
    }

    let processedItems = 0;
    let errors = [];

    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      for (const [index, row] of data.entries()) {
        try {
          const rowNum = index + 2; // Excel row number (assuming header in row 1)

          if (!row.child_item_no) {
            errors.push({
              row: rowNum,
              data: row,
              error: 'Missing child_item_no'
            });
            continue;
          }

          // Insert child item
          await connection.execute(`
            INSERT INTO child_items (item_no, item_name, description, standard_cost, supplier) 
            VALUES (?, ?, ?, ?, ?) 
            ON DUPLICATE KEY UPDATE 
              item_name = COALESCE(VALUES(item_name), item_name),
              description = COALESCE(VALUES(description), description),
              standard_cost = COALESCE(VALUES(standard_cost), standard_cost),
              supplier = COALESCE(VALUES(supplier), supplier)
          `, [
            row.child_item_no,
            row.child_item_name || row.item_name || `Component ${row.child_item_no}`,
            row.description || '',
            parseFloat(row.standard_cost || row.cost || 0),
            row.supplier || ''
          ]);

          // Insert client additional item
          await connection.execute(`
            INSERT INTO client_additional_items 
            (main_item_no, client_id, child_item_no, quantity, item_relation, special_requirement, cost_impact)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
              quantity = VALUES(quantity),
              item_relation = VALUES(item_relation),
              special_requirement = VALUES(special_requirement),
              cost_impact = VALUES(cost_impact)
          `, [
            main_item_no,
            client_id,
            row.child_item_no,
            parseInt(row.quantity || 1),
            row.item_relation || row.relation || 'I',
            row.special_requirement || row.requirement || '',
            parseFloat(row.cost_impact || row.cost || 0)
          ]);

          processedItems++;
        } catch (itemError) {
          errors.push({
            row: index + 2,
            data: row,
            error: itemError.message
          });
        }
      }

      await connection.commit();
      
      // Clean up uploaded file
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting uploaded file:', err);
      });

      res.json({
        success: true,
        processedItems,
        totalRows: data.length,
        errors: errors.length > 0 ? errors : null,
        message: `Successfully processed ${processedItems} out of ${data.length} items`
      });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('Error processing Excel file:', error);
    
    // Clean up uploaded file in case of error
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting uploaded file:', err);
      });
    }
    
    res.status(500).json({ error: 'Error processing Excel file: ' + error.message });
  }
});

// Generate hybrid BOM report
app.get('/api/reports/hybrid-bom/:itemNo/:clientId?', async (req, res) => {
  try {
    const { itemNo, clientId } = req.params;
    
    const [mainItem] = await pool.execute(
      'SELECT * FROM main_items WHERE item_no = ?',
      [itemNo]
    );

    if (mainItem.length === 0) {
      return res.status(404).json({ error: 'Main item not found' });
    }

    let bomQuery;
    let params;
    
    if (clientId && clientId !== 'base') {
      // Complete BOM for specific client
      bomQuery = `
        SELECT 
          item_type,
          child_item_no,
          child_item_name,
          quantity,
          item_relation,
          standard_cost,
          line_total
        FROM complete_bom_view 
        WHERE main_item_no = ? 
        AND (client_id = 'ALL' OR client_id = ?)
        ORDER BY sort_order, child_item_no
      `;
      params = [itemNo, clientId];
    } else {
      // Base BOM only
      bomQuery = `
        SELECT 
          item_type,
          child_item_no,
          child_item_name,
          quantity,
          item_relation,
          standard_cost,
          line_total
        FROM complete_bom_view 
        WHERE main_item_no = ? 
        AND client_id = 'ALL'
        ORDER BY sort_order, child_item_no
      `;
      params = [itemNo];
    }

    const [bomItems] = await pool.execute(bomQuery, params);

    // Get client info if specified
    let clientInfo = null;
    if (clientId && clientId !== 'base') {
      const [client] = await pool.execute(
        'SELECT * FROM clients WHERE client_id = ?',
        [clientId]
      );
      clientInfo = client[0] || null;
    }

    const report = {
      title: `Hybrid BOM Report`,
      generatedAt: new Date().toISOString(),
      mainItem: {
        itemNo: mainItem[0].item_no,
        itemName: mainItem[0].item_name,
        category: mainItem[0].category,
        description: mainItem[0].description,
        clientId: clientId || 'BASE_BOM'
      },
      client: clientInfo,
      bomStructure: {
        common: bomItems.filter(item => item.item_type === 'COMMON'),
        specific: bomItems.filter(item => item.item_type === 'SPECIFIC'),
        clientAdditional: bomItems.filter(item => item.item_type === 'CLIENT_ADDITIONAL')
      },
      summary: {
        commonItems: bomItems.filter(item => item.item_type === 'COMMON').length,
        specificItems: bomItems.filter(item => item.item_type === 'SPECIFIC').length,
        clientAdditionalItems: bomItems.filter(item => item.item_type === 'CLIENT_ADDITIONAL').length,
        totalComponents: bomItems.length,
        totalQuantity: bomItems.reduce((sum, item) => sum + item.quantity, 0),
        totalCost: Math.round(bomItems.reduce((sum, item) => sum + parseFloat(item.line_total || 0), 0) * 100) / 100
      },
      itemDetails: bomItems
    };

    res.json(report);
  } catch (error) {
    console.error('Error generating hybrid BOM report:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get BOM comparison between clients
app.get('/api/main-items/:itemNo/client-comparison', async (req, res) => {
  try {
    const { itemNo } = req.params;
    
    // Get base BOM info
    const [baseBOM] = await pool.execute(`
      SELECT 
        (SELECT COUNT(*) FROM common_items) as common_count,
        COALESCE((SELECT COUNT(*) FROM main_item_specific_items WHERE main_item_no = ?), 0) as specific_count,
        COALESCE(GetBaseBOMCost(?), 0) as base_cost
    `, [itemNo, itemNo]);
    
    const baseInfo = baseBOM[0];
    const baseCount = baseInfo.common_count + baseInfo.specific_count;
    
    // Get client comparisons
    const [clientComparison] = await pool.execute(`
      SELECT 
        cai.client_id,
        c.client_name,
        c.special_requirements,
        COUNT(cai.child_item_no) as additional_items,
        SUM(cai.quantity) as additional_quantity,
        SUM(cai.cost_impact) as additional_cost,
        ? as base_items,
        (? + COUNT(cai.child_item_no)) as total_items,
        (? + SUM(cai.cost_impact)) as total_cost
      FROM client_additional_items cai
      JOIN clients c ON cai.client_id = c.client_id
      WHERE cai.main_item_no = ?
      GROUP BY cai.client_id, c.client_name, c.special_requirements
      ORDER BY cai.client_id
    `, [baseCount, baseCount, baseInfo.base_cost, itemNo]);

    // Get main item details
    const [mainItem] = await pool.execute(
      'SELECT * FROM main_items WHERE item_no = ?',
      [itemNo]
    );

    res.json({
      mainItem: mainItem[0] || null,
      baseStructure: {
        commonItems: baseInfo.common_count,
        specificItems: baseInfo.specific_count,
        baseTotal: baseCount,
        baseCost: baseInfo.base_cost
      },
      clientComparison: clientComparison
    });
  } catch (error) {
    console.error('Error fetching client comparison:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get database statistics
app.get('/api/stats', async (req, res) => {
  try {
    const [stats] = await pool.execute(`
      SELECT 
        'main_items' as table_name,
        COUNT(*) as record_count
      FROM main_items
      UNION ALL
      SELECT 'child_items', COUNT(*) FROM child_items
      UNION ALL
      SELECT 'common_items', COUNT(*) FROM common_items
      UNION ALL
      SELECT 'main_item_specific_items', COUNT(*) FROM main_item_specific_items
      UNION ALL
      SELECT 'client_additional_items', COUNT(*) FROM client_additional_items
      UNION ALL
      SELECT 'clients', COUNT(*) FROM clients
    `);

    const [categories] = await pool.execute(`
      SELECT 
        category,
        COUNT(*) as count
      FROM main_items
      GROUP BY category
      ORDER BY count DESC
    `);

    const [suppliers] = await pool.execute(`
      SELECT 
        supplier,
        COUNT(*) as item_count,
        AVG(standard_cost) as avg_cost
      FROM child_items
      WHERE supplier IS NOT NULL
      GROUP BY supplier
      ORDER BY item_count DESC
      LIMIT 10
    `);

    res.json({
      tableStats: stats,
      categories: categories,
      topSuppliers: suppliers,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ error: `File upload error: ${error.message}` });
  }
  
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
async function startServer() {
  try {
    await testConnection();
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Database: hybrid_bom_system`);
      console.log(`🏥 Health check: http://localhost:${PORT}/api/health`);
      console.log(`📈 Statistics: http://localhost:${PORT}/api/stats`);
      console.log(`📋 Main items: http://localhost:${PORT}/api/main-items`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();