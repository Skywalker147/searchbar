import React, { useState, useEffect } from 'react';
import { Search, FileText, Package, Download, Upload, AlertCircle, CheckCircle, Users, ArrowRight, Plus, Layers, DollarSign, TrendingUp, BarChart3, Wrench, Building2 } from 'lucide-react';

const API_BASE_URL = 'http://localhost:3001/api';

const ItemManagementApp = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMainItem, setSelectedMainItem] = useState(null);
  const [baseBOM, setBaseBOM] = useState(null);
  const [availableClients, setAvailableClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [selectedClientInfo, setSelectedClientInfo] = useState(null);
  const [completeBOM, setCompleteBOM] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadStatus, setUploadStatus] = useState('');
  const [step, setStep] = useState('search'); // 'search', 'viewBase', 'selectClient', 'viewComplete'
  const [stats, setStats] = useState(null);

  // Load stats on component mount
  useEffect(() => {
    loadStats();
  }, []);

  // Load system statistics
  const loadStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/stats`);
      const data = await response.json();
      setStats(data);
    } catch (err) {
      console.error('Error loading stats:', err);
    }
  };

  // Search for main items
  const searchMainItems = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/search/main-items?query=${encodeURIComponent(query)}`);
      const data = await response.json();
      setSearchResults(data);
    } catch (err) {
      console.error('Search error:', err);
      setError('Error searching items');
    }
  };

  // Get base BOM (common + specific items)
  const getBaseBOM = async (itemNo) => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${API_BASE_URL}/main-items/${itemNo}/base-bom`);
      
      if (!response.ok) {
        throw new Error('Main item not found');
      }
      
      const data = await response.json();
      setSelectedMainItem(data.mainItem);
      setBaseBOM(data);
      setAvailableClients(data.availableClients);
      setStep('viewBase');
      setSearchResults([]);
    } catch (err) {
      console.error('Error fetching base BOM:', err);
      setError('Error fetching item details.');
    } finally {
      setLoading(false);
    }
  };

  // Get complete BOM (base + client additions)
  const getCompleteBOM = async (itemNo, clientId) => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${API_BASE_URL}/main-items/${itemNo}/clients/${clientId}/complete-bom`);
      
      if (!response.ok) {
        throw new Error('BOM not found for this item and client combination');
      }
      
      const data = await response.json();
      setCompleteBOM(data);
      setSelectedClient(clientId);
      setSelectedClientInfo(data.client);
      setStep('viewComplete');
    } catch (err) {
      console.error('Complete BOM fetch error:', err);
      setError('Error fetching complete BOM details.');
    } finally {
      setLoading(false);
    }
  };

  // Handle search input changes
  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      if (searchQuery && step === 'search') {
        searchMainItems(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(delayedSearch);
  }, [searchQuery, step]);

  // Handle search form submission
  const handleSearch = (e) => {
    if (e) e.preventDefault();
    if (searchQuery.trim()) {
      getBaseBOM(searchQuery.trim());
    }
  };

  // Reset to search
  const resetToSearch = () => {
    setStep('search');
    setSelectedMainItem(null);
    setBaseBOM(null);
    setAvailableClients([]);
    setSelectedClient(null);
    setSelectedClientInfo(null);
    setCompleteBOM(null);
    setError('');
    setSearchQuery('');
  };

  // Back to base BOM
  const backToBaseBOM = () => {
    setStep('viewBase');
    setSelectedClient(null);
    setSelectedClientInfo(null);
    setCompleteBOM(null);
    setError('');
  };

  // Download report
  const downloadReport = async (type = 'complete') => {
    if (!selectedMainItem) return;

    try {
      let url;
      let filename;
      
      if (type === 'base') {
        url = `${API_BASE_URL}/reports/hybrid-bom/${selectedMainItem.item_no}/base`;
        filename = `BASE_BOM_${selectedMainItem.item_no}_${new Date().toISOString().split('T')[0]}.json`;
      } else {
        url = `${API_BASE_URL}/reports/hybrid-bom/${selectedMainItem.item_no}/${selectedClient}`;
        filename = `COMPLETE_BOM_${selectedMainItem.item_no}_${selectedClient}_${new Date().toISOString().split('T')[0]}.json`;
      }
      
      const response = await fetch(url);
      const data = await response.json();
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error('Download error:', err);
      setError('Error downloading report');
    }
  };

  // Handle file upload for client additional items
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedMainItem || !selectedClient) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('main_item_no', selectedMainItem.item_no);
    formData.append('client_id', selectedClient);

    setUploadStatus('uploading');

    try {
      const response = await fetch(`${API_BASE_URL}/upload-client-additional`, {
        method: 'POST',
        body: formData
      });

      const result = await response.json();
      
      if (result.success) {
        setUploadStatus('success');
        // Refresh the complete BOM
        getCompleteBOM(selectedMainItem.item_no, selectedClient);
        setTimeout(() => setUploadStatus(''), 3000);
      } else {
        setUploadStatus('error');
        setError(result.error || 'Upload failed');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setUploadStatus('error');
      setError('Upload failed: ' + err.message);
    }
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  // Component for BOM items table
  const BOMItemsTable = ({ items, title, bgColor = "bg-gray-50", showCost = true }) => (
    <div className={`${bgColor} rounded-lg p-4 mb-4`}>
      <h4 className="font-semibold text-gray-900 mb-3 flex items-center justify-between">
        <span className="flex items-center">
          <Layers className="h-4 w-4 mr-2 text-blue-600" />
          {title} ({items.length} items)
        </span>
        {showCost && (
          <span className="text-sm font-medium text-gray-600">
            Total: {formatCurrency(items.reduce((sum, item) => sum + parseFloat(item.line_total || 0), 0))}
          </span>
        )}
      </h4>
      
      {items.length === 0 ? (
        <p className="text-gray-500 text-sm italic">No items in this category</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 px-3 font-medium">Item No</th>
                <th className="text-left py-2 px-3 font-medium">Item Name</th>
                <th className="text-center py-2 px-3 font-medium">Qty</th>
                {showCost && <th className="text-right py-2 px-3 font-medium">Unit Cost</th>}
                {showCost && <th className="text-right py-2 px-3 font-medium">Total Cost</th>}
                <th className="text-center py-2 px-3 font-medium">Type</th>
                <th className="text-left py-2 px-3 font-medium">Supplier</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={index} className="border-b border-gray-100 last:border-b-0 hover:bg-white/50">
                  <td className="py-2 px-3 font-medium text-blue-600">{item.child_item_no}</td>
                  <td className="py-2 px-3 text-gray-700">
                    <div>
                      <div className="font-medium">{item.child_item_name}</div>
                      {item.child_description && (
                        <div className="text-xs text-gray-500 mt-1">{item.child_description}</div>
                      )}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-center">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {item.quantity}
                    </span>
                  </td>
                  {showCost && (
                    <td className="py-2 px-3 text-right font-medium">
                      {formatCurrency(item.standard_cost)}
                    </td>
                  )}
                  {showCost && (
                    <td className="py-2 px-3 text-right font-bold">
                      {formatCurrency(item.line_total)}
                    </td>
                  )}
                  <td className="py-2 px-3 text-center">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      item.item_relation === 'I' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {item.item_relation === 'I' ? 'Item' : 'Ref'}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-gray-600 text-xs">
                    {item.supplier || 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Package className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Hybrid BOM Management System</h1>
                <p className="text-gray-500">Common + Specific + Client Additional Items</p>
              </div>
            </div>
            
            {/* System Stats */}
            {stats && (
              <div className="flex items-center space-x-6 text-sm">
                <div className="text-center">
                  <div className="font-bold text-lg text-blue-600">
                    {stats.tableStats.find(s => s.table_name === 'main_items')?.record_count || 0}
                  </div>
                  <div className="text-gray-500">Main Items</div>
                </div>
                <div className="text-center">
                  <div className="font-bold text-lg text-green-600">
                    {stats.tableStats.find(s => s.table_name === 'child_items')?.record_count || 0}
                  </div>
                  <div className="text-gray-500">Components</div>
                </div>
                <div className="text-center">
                  <div className="font-bold text-lg text-purple-600">
                    {stats.tableStats.find(s => s.table_name === 'clients')?.record_count || 0}
                  </div>
                  <div className="text-gray-500">Clients</div>
                </div>
              </div>
            )}
            
            {/* File Upload for Client Additional Items */}
            {step === 'viewComplete' && selectedMainItem && selectedClient && (
              <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2 bg-green-50 hover:bg-green-100 text-green-700 px-4 py-2 rounded-lg cursor-pointer transition-colors">
                  <Upload className="h-4 w-4" />
                  <span>Add Client Items</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                
                {uploadStatus && (
                  <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
                    uploadStatus === 'success' ? 'bg-green-100 text-green-700' :
                    uploadStatus === 'error' ? 'bg-red-100 text-red-700' :
                    'bg-blue-100 text-blue-700'
                  }`}>
                    {uploadStatus === 'success' && <CheckCircle className="h-4 w-4" />}
                    {uploadStatus === 'error' && <AlertCircle className="h-4 w-4" />}
                    <span>
                      {uploadStatus === 'uploading' && 'Uploading...'}
                      {uploadStatus === 'success' && 'Upload successful!'}
                      {uploadStatus === 'error' && 'Upload failed'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Breadcrumb */}
        {step !== 'search' && (
          <div className="bg-white rounded-lg p-4 mb-6 flex items-center space-x-2 text-sm">
            <button 
              onClick={resetToSearch}
              className="text-blue-600 hover:text-blue-800 flex items-center space-x-1"
            >
              <Search className="h-3 w-3" />
              <span>Search</span>
            </button>
            <ArrowRight className="h-4 w-4 text-gray-400" />
            {selectedMainItem && (
              <>
                <button 
                  onClick={step === 'viewComplete' ? backToBaseBOM : undefined}
                  className={`flex items-center space-x-1 ${step === 'viewComplete' ? 'text-blue-600 hover:text-blue-800 cursor-pointer' : 'text-gray-600'}`}
                >
                  <Package className="h-3 w-3" />
                  <span>{selectedMainItem.item_no} (Base BOM)</span>
                </button>
                {step === 'viewComplete' && (
                  <>
                    <ArrowRight className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600 flex items-center space-x-1">
                      <Users className="h-3 w-3" />
                      <span>Client {selectedClient}</span>
                    </span>
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* Step 1: Search Section */}
        {step === 'search' && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Search className="h-5 w-5 mr-2 text-blue-600" />
              Search Main Item
            </h2>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Enter Main Item ID (e.g., FG2000) or search by name/category"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-lg"
                />
              </div>
              
              {/* Search Suggestions */}
              {searchResults.length > 0 && (
                <div className="bg-gray-50 rounded-lg border border-gray-200 max-h-60 overflow-y-auto">
                  {searchResults.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSearchQuery(item.item_no);
                        setSearchResults([]);
                        getBaseBOM(item.item_no);
                      }}
                      className="p-4 hover:bg-white cursor-pointer border-b border-gray-200 last:border-b-0"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="font-medium text-gray-900 flex items-center space-x-2">
                            <span>{item.item_no}</span>
                            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                              {item.category}
                            </span>
                          </div>
                          <div className="text-sm text-gray-500 truncate mt-1">{item.item_name}</div>
                        </div>
                        <div className="ml-4 text-right text-xs">
                          <div className="text-blue-600 font-medium">
                            {item.base_total} base items
                          </div>
                          <div className="text-gray-500">
                            {item.common_items} common + {item.specific_items} specific
                          </div>
                          <div className="text-green-600 font-medium">
                            {formatCurrency(item.base_cost)}
                          </div>
                          {item.clients_count > 0 && (
                            <div className="text-purple-600 text-xs mt-1">
                              {item.clients_count} client{item.clients_count !== 1 ? 's' : ''} with additions
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              <button
                onClick={handleSearch}
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-3 px-6 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Search className="h-5 w-5" />
                    <span>View Base BOM</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Base BOM Display */}
        {step === 'viewBase' && baseBOM && selectedMainItem && (
          <div className="bg-white rounded-xl shadow-lg overflow-hidden mb-6">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Base BOM: {selectedMainItem.item_no}</h2>
                  <p className="text-blue-100 text-lg">{selectedMainItem.item_name}</p>
                  <div className="mt-2 flex items-center space-x-4 text-sm">
                    <span className="bg-white/20 px-3 py-1 rounded-full flex items-center space-x-1">
                      <Building2 className="h-3 w-3" />
                      <span>{selectedMainItem.category}</span>
                    </span>
                    <span className="bg-white/20 px-3 py-1 rounded-full">
                      Common + Specific Items
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => downloadReport('base')}
                  className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Base BOM</span>
                </button>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 p-6 bg-gray-50">
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-1 flex items-center">
                  <Layers className="h-4 w-4 mr-1 text-green-600" />
                  Common Items
                </h3>
                <p className="text-2xl font-bold text-green-600">
                  {baseBOM.summary.commonItemsCount}
                </p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-1 flex items-center">
                  <Wrench className="h-4 w-4 mr-1 text-blue-600" />
                  Specific Items
                </h3>
                <p className="text-2xl font-bold text-blue-600">
                  {baseBOM.summary.specificItemsCount}
                </p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-1">Total Base Items</h3>
                <p className="text-2xl font-bold text-gray-900">{baseBOM.summary.baseItemsCount}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-1 flex items-center">
                  <DollarSign className="h-4 w-4 mr-1 text-gray-600" />
                  Base Cost
                </h3>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(baseBOM.summary.baseTotalCost)}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-1 flex items-center">
                  <Users className="h-4 w-4 mr-1 text-purple-600" />
                  Clients Available
                </h3>
                <p className="text-2xl font-bold text-purple-600">{baseBOM.summary.availableClientsCount}</p>
              </div>
            </div>

            {/* BOM Items */}
            <div className="p-6">
              <BOMItemsTable 
                items={baseBOM.baseBOM.filter(item => item.item_type === 'COMMON')}
                title="Common Items (Used by All Main Items)"
                bgColor="bg-green-50"
              />
              
              <BOMItemsTable 
                items={baseBOM.baseBOM.filter(item => item.item_type === 'SPECIFIC')}
                title="Specific Items (Unique to This Main Item)"
                bgColor="bg-blue-50"
              />

              {/* Client Selection */}
              {availableClients.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-semibold text-gray-900 mb-4 flex items-center">
                    <Users className="h-5 w-5 mr-2 text-purple-600" />
                    Available Clients with Additional Items
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {availableClients.map((client) => (
                      <div
                        key={client.client_id}
                        onClick={() => getCompleteBOM(selectedMainItem.item_no, client.client_id)}
                        className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border-2 border-purple-200 hover:border-purple-400 cursor-pointer transition-all hover:shadow-md"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-2">
                            <Users className="h-5 w-5 text-purple-600" />
                            <span className="font-semibold text-gray-900">{client.client_id}</span>
                          </div>
                          <Plus className="h-4 w-4 text-purple-600" />
                        </div>
                        <div className="text-sm space-y-1 mb-3">
                          <div className="font-medium text-gray-700">{client.client_name}</div>
                          <div className="text-gray-600">{client.contact_person}</div>
                        </div>
                        <div className="text-sm space-y-1">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Additional Items:</span>
                            <span className="font-medium">+{client.additional_items_count}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Additional Qty:</span>
                            <span className="font-medium">+{client.additional_quantity}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Cost Impact:</span>
                            <span className="font-medium text-green-600">{formatCurrency(client.cost_impact)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Complete BOM Display */}
        {step === 'viewComplete' && completeBOM && selectedMainItem && (
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold mb-2">
                    Complete BOM: {selectedMainItem.item_no} - {selectedClient}
                  </h2>
                  <p className="text-purple-100 text-lg">{selectedMainItem.item_name}</p>
                  {selectedClientInfo && (
                    <div className="mt-2 text-sm">
                      <div className="bg-white/20 px-3 py-1 rounded-full inline-block mr-2">
                        <span className="font-medium">{selectedClientInfo.client_name}</span>
                      </div>
                      <div className="mt-2 text-purple-200">
                        Contact: {selectedClientInfo.contact_person}
                      </div>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => downloadReport('complete')}
                  className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Complete BOM</span>
                </button>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4 p-6 bg-gray-50">
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-1 flex items-center">
                  <Layers className="h-4 w-4 mr-1 text-green-600" />
                  Common
                </h3>
                <p className="text-2xl font-bold text-green-600">{completeBOM.summary.commonItems}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-1 flex items-center">
                  <Wrench className="h-4 w-4 mr-1 text-blue-600" />
                  Specific
                </h3>
                <p className="text-2xl font-bold text-blue-600">{completeBOM.summary.specificItems}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-1 flex items-center">
                  <Plus className="h-4 w-4 mr-1 text-purple-600" />
                  Additional
                </h3>
                <p className="text-2xl font-bold text-purple-600">{completeBOM.summary.clientAdditionalItems}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-1">Total Items</h3>
                <p className="text-2xl font-bold text-gray-900">{completeBOM.summary.totalItems}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-1 flex items-center">
                  <DollarSign className="h-4 w-4 mr-1 text-gray-600" />
                  Base Cost
                </h3>
                <p className="text-lg font-bold text-gray-900">{formatCurrency(completeBOM.summary.baseCost)}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-1 flex items-center">
                  <TrendingUp className="h-4 w-4 mr-1 text-green-600" />
                  Total Cost
                </h3>
                <p className="text-lg font-bold text-green-600">{formatCurrency(completeBOM.summary.totalCost)}</p>
              </div>
            </div>

            {/* Complete BOM Items */}
            <div className="p-6">
              <BOMItemsTable 
                items={completeBOM.groupedBOM.common}
                title="Common Items (Used by All Main Items)"
                bgColor="bg-green-50"
              />
              
              <BOMItemsTable 
                items={completeBOM.groupedBOM.specific}
                title="Specific Items (Unique to This Main Item)"
                bgColor="bg-blue-50"
              />
              
              <BOMItemsTable 
                items={completeBOM.groupedBOM.clientAdditional}
                title={`Client Additional Items (${selectedClient} Only)`}
                bgColor="bg-purple-50"
              />

              {/* Cost Breakdown */}
              <div className="mt-6 bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <BarChart3 className="h-4 w-4 mr-2 text-gray-600" />
                  Cost Breakdown
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white p-3 rounded">
                    <div className="text-sm text-gray-600">Base BOM Cost</div>
                    <div className="text-lg font-bold text-gray-900">{formatCurrency(completeBOM.summary.baseCost)}</div>
                  </div>
                  <div className="bg-white p-3 rounded">
                    <div className="text-sm text-gray-600">Client Additional Cost</div>
                    <div className="text-lg font-bold text-purple-600">{formatCurrency(completeBOM.summary.additionalCost)}</div>
                  </div>
                  <div className="bg-white p-3 rounded border-2 border-green-200">
                    <div className="text-sm text-gray-600">Complete BOM Total</div>
                    <div className="text-xl font-bold text-green-600">{formatCurrency(completeBOM.summary.totalCost)}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start space-x-3">
            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>Hybrid BOM Management System - Common + Specific + Client Additional Items</p>
        </div>
      </div>
    </div>
  );
};

export default ItemManagementApp;