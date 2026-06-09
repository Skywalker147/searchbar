-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jun 03, 2025 at 01:25 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `hybrid_bom_system`
--

DELIMITER $$
--
-- Functions
--
CREATE DEFINER=`root`@`localhost` FUNCTION `GetBaseBOMCost` (`main_item` VARCHAR(50)) RETURNS DECIMAL(10,2) DETERMINISTIC READS SQL DATA BEGIN
    DECLARE total_cost DECIMAL(10,2) DEFAULT 0;
    
    SELECT SUM(line_total) 
    INTO total_cost
    FROM complete_bom_view 
    WHERE main_item_no = main_item AND client_id = 'ALL';
    
    RETURN COALESCE(total_cost, 0);
END$$

CREATE DEFINER=`root`@`localhost` FUNCTION `GetCompleteBOMCost` (`main_item` VARCHAR(50), `client` VARCHAR(50)) RETURNS DECIMAL(10,2) DETERMINISTIC READS SQL DATA BEGIN
    DECLARE total_cost DECIMAL(10,2) DEFAULT 0;
    
    SELECT SUM(line_total) 
    INTO total_cost
    FROM complete_bom_view 
    WHERE main_item_no = main_item 
    AND (client_id = 'ALL' OR client_id = client);
    
    RETURN COALESCE(total_cost, 0);
END$$

DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `child_items`
--

CREATE TABLE `child_items` (
  `id` int(11) NOT NULL,
  `item_no` varchar(50) NOT NULL,
  `item_name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `unit_of_measure` varchar(20) DEFAULT 'PCS',
  `standard_cost` decimal(10,2) DEFAULT NULL,
  `supplier` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `child_items`
--

INSERT INTO `child_items` (`id`, `item_no`, `item_name`, `description`, `unit_of_measure`, `standard_cost`, `supplier`, `created_at`, `updated_at`) VALUES
(1, 'COM_001', 'DRIVER PIN SET 5PC BRASS', 'Standard driver pin set, 5 pieces, brass material', 'SET', 2.50, 'BRASS_SUPPLIERS_INC', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(2, 'COM_002', 'KEY PIN SET 5PC BRASS', 'Standard key pin set, 5 pieces, brass material', 'SET', 2.25, 'BRASS_SUPPLIERS_INC', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(3, 'COM_003', 'TOP CAP SPRING STEEL', 'Top cap spring, high carbon steel', 'PCS', 0.75, 'SPRING_TECH_LTD', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(4, 'COM_004', 'BOTTOM CAP SPRING STEEL', 'Bottom cap spring, high carbon steel', 'PCS', 0.75, 'SPRING_TECH_LTD', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(5, 'COM_005', 'BIBLE ASSEMBLY BRASS', 'Bible assembly, precision machined brass', 'PCS', 4.50, 'PRECISION_MACHINING_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(6, 'COM_006', 'CAM ASSEMBLY 30DEG STEEL', 'Cam assembly, 30 degree, hardened steel', 'PCS', 3.25, 'STEEL_COMPONENTS_LTD', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(7, 'COM_007', 'RETAINING CLIP STEEL', 'Retaining clip, spring steel', 'PCS', 0.35, 'SPRING_TECH_LTD', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(8, 'COM_008', 'MOUNTING SCREW M4X8 SS', 'Mounting screw M4x8mm, stainless steel', 'PCS', 0.25, 'FASTENERS_UNLIMITED', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(9, 'COM_009', 'CYLINDER PLUG BRASS', 'Cylinder plug, precision machined brass', 'PCS', 5.75, 'PRECISION_MACHINING_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(10, 'COM_010', 'ANTI-DRILL PIN HARDENED', 'Anti-drill pin, hardened steel', 'PCS', 1.85, 'SECURITY_COMPONENTS_INC', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(11, 'SPEC_70_001', '70MM CYLINDER BODY BRASS AB', '70mm cylinder body, antique brass finish', 'PCS', 12.50, 'CYLINDER_BODIES_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(12, 'SPEC_70_002', '70MM CYLINDER BODY BRASS AC', '70mm cylinder body, antique copper finish', 'PCS', 12.75, 'CYLINDER_BODIES_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(13, 'SPEC_70_003', '70MM CYLINDER BODY BRASS BLACK', '70mm cylinder body, black finish', 'PCS', 13.00, 'CYLINDER_BODIES_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(14, 'SPEC_70_004', '70MM CORE ASSEMBLY AB', '70mm core assembly, antique brass', 'PCS', 8.25, 'CORE_ASSEMBLIES_LTD', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(15, 'SPEC_70_005', '70MM CORE ASSEMBLY AC', '70mm core assembly, antique copper', 'PCS', 8.50, 'CORE_ASSEMBLIES_LTD', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(16, 'SPEC_70_006', '70MM CORE ASSEMBLY BLACK', '70mm core assembly, black finish', 'PCS', 8.75, 'CORE_ASSEMBLIES_LTD', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(17, 'SPEC_80_001', '80MM CYLINDER BODY BRASS AB', '80mm cylinder body, antique brass finish', 'PCS', 14.50, 'CYLINDER_BODIES_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(18, 'SPEC_80_002', '80MM CYLINDER BODY BRASS AC', '80mm cylinder body, antique copper finish', 'PCS', 14.75, 'CYLINDER_BODIES_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(19, 'SPEC_80_003', '80MM CORE ASSEMBLY AB', '80mm core assembly, antique brass', 'PCS', 9.25, 'CORE_ASSEMBLIES_LTD', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(20, 'SPEC_80_004', '80MM CORE ASSEMBLY AC', '80mm core assembly, antique copper', 'PCS', 9.50, 'CORE_ASSEMBLIES_LTD', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(21, 'SPEC_90_001', '90MM CYLINDER BODY BRASS AB', '90mm cylinder body, antique brass finish', 'PCS', 16.50, 'CYLINDER_BODIES_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(22, 'SPEC_90_002', '90MM CORE ASSEMBLY AB', '90mm core assembly, antique brass', 'PCS', 10.25, 'CORE_ASSEMBLIES_LTD', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(23, 'SPEC_TT_001', 'THUMB TURN KNOB BRASS AB', 'Thumb turn knob, antique brass finish', 'PCS', 6.75, 'SPECIALTY_HARDWARE_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(24, 'SPEC_TT_002', 'THUMB TURN MECHANISM', 'Thumb turn internal mechanism', 'PCS', 4.25, 'SPECIALTY_HARDWARE_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(25, 'SPEC_KA_001', 'KEYED ALIKE PIN SET SPECIAL', 'Special pin set for keyed alike system', 'SET', 5.50, 'SECURITY_COMPONENTS_INC', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(26, 'SPEC_KA_002', 'MASTER KEY CHAMBER', 'Master key chamber assembly', 'PCS', 7.25, 'SECURITY_COMPONENTS_INC', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(27, 'CLIENT_001_001', 'ANTI-CORROSION COATING KIT', 'Special anti-corrosion coating for automotive use', 'KIT', 8.50, 'COATINGS_SPECIALIST_INC', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(28, 'CLIENT_001_002', 'AUTOMOTIVE GRADE GASKET', 'Special gasket for automotive applications', 'PCS', 2.25, 'AUTOMOTIVE_SEALS_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(29, 'CLIENT_001_003', 'VIBRATION DAMPENER', 'Vibration dampening component for automotive', 'PCS', 3.75, 'AUTOMOTIVE_COMPONENTS_LTD', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(30, 'CLIENT_002_001', 'ISO 9001 CERTIFICATION LABEL', 'Certification label for ISO compliance', 'PCS', 0.85, 'COMPLIANCE_LABELS_EU', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(31, 'CLIENT_002_002', 'EU MARKING PLATE', 'CE marking compliance plate', 'PCS', 1.25, 'COMPLIANCE_LABELS_EU', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(32, 'CLIENT_002_003', 'GERMAN LANGUAGE MANUAL', 'German installation manual', 'PCS', 2.50, 'TECHNICAL_DOCS_GMBH', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(33, 'CLIENT_002_004', 'METRIC FASTENER SET', 'Metric fasteners for EU standards', 'SET', 3.25, 'EUROPEAN_FASTENERS_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(34, 'CLIENT_003_001', 'JIS COMPLIANCE SEAL', 'JIS standard compliance seal', 'PCS', 1.50, 'JIS_COMPLIANCE_JP', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(35, 'CLIENT_003_002', 'JAPANESE MANUAL SET', 'Japanese language documentation', 'SET', 4.75, 'JAPAN_TECH_DOCS_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(36, 'CLIENT_003_003', 'SEISMIC SAFETY BRACKET', 'Earthquake safety mounting bracket', 'PCS', 12.50, 'SEISMIC_SAFETY_JAPAN', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(37, 'CLIENT_004_001', 'HIGH TEMP RESISTANT SEAL', 'High temperature resistant sealing', 'PCS', 6.25, 'DESERT_SEALS_LLC', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(38, 'CLIENT_004_002', 'SAND PROTECTION COVER', 'Sand and dust protection cover', 'PCS', 4.50, 'ENVIRONMENTAL_PROTECTION_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(39, 'CLIENT_004_003', 'ARABIC INSTALLATION GUIDE', 'Arabic language installation guide', 'PCS', 3.25, 'MIDDLE_EAST_TRANSLATIONS', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(40, 'CLIENT_005_001', 'TROPICAL CLIMATE COATING', 'Humidity and salt air protection coating', 'KIT', 7.75, 'TROPICAL_COATINGS_SA', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(41, 'CLIENT_005_002', 'CORROSION INHIBITOR PACK', 'Corrosion inhibitor for coastal environments', 'PACK', 5.50, 'MARINE_PROTECTION_CO', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(42, 'CLIENT_005_003', 'PORTUGUESE MANUAL', 'Portuguese installation manual', 'PCS', 2.25, 'SA_TECHNICAL_DOCS', '2025-06-03 09:15:07', '2025-06-03 09:15:07');

-- --------------------------------------------------------

--
-- Table structure for table `clients`
--

CREATE TABLE `clients` (
  `id` int(11) NOT NULL,
  `client_id` varchar(50) NOT NULL,
  `client_name` varchar(255) NOT NULL,
  `contact_person` varchar(100) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `special_requirements` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `clients`
--

INSERT INTO `clients` (`id`, `client_id`, `client_name`, `contact_person`, `email`, `phone`, `address`, `special_requirements`, `created_at`) VALUES
(1, 'CLIENT_001', 'Automotive Solutions Ltd', 'John Smith', 'j.smith@autosolutions.com', '+1-555-0101', '123 Industrial Park, Detroit, MI 48201', 'Requires special anti-corrosion coating', '2025-06-03 09:15:07'),
(2, 'CLIENT_002', 'European Manufacturing GmbH', 'Hans Mueller', 'h.mueller@euromanuf.de', '+49-30-12345678', 'Industriestraße 45, 10115 Berlin, Germany', 'ISO 9001 compliance required', '2025-06-03 09:15:07'),
(3, 'CLIENT_003', 'Asia Pacific Industries', 'Tanaka Hiroshi', 'h.tanaka@apindustries.jp', '+81-3-1234-5678', '2-1-1 Marunouchi, Chiyoda, Tokyo 100-6390, Japan', 'JIS standards compliance', '2025-06-03 09:15:07'),
(4, 'CLIENT_004', 'Middle East Construction Co', 'Ahmed Al-Rashid', 'a.rashid@mecc.ae', '+971-4-123-4567', 'Dubai International Financial Centre, Dubai, UAE', 'High temperature resistance required', '2025-06-03 09:15:07'),
(5, 'CLIENT_005', 'South American Exports SA', 'Carlos Rodriguez', 'c.rodriguez@saexports.com.br', '+55-11-9876-5432', 'Av. Paulista 1000, São Paulo, SP 01310-100, Brazil', 'Tropical climate protection needed', '2025-06-03 09:15:07');

-- --------------------------------------------------------

--
-- Table structure for table `client_additional_items`
--

CREATE TABLE `client_additional_items` (
  `id` int(11) NOT NULL,
  `main_item_no` varchar(50) NOT NULL,
  `client_id` varchar(50) NOT NULL,
  `child_item_no` varchar(50) NOT NULL,
  `quantity` int(11) NOT NULL DEFAULT 1,
  `item_relation` varchar(10) DEFAULT 'I',
  `special_requirement` text DEFAULT NULL,
  `cost_impact` decimal(10,2) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `client_additional_items`
--

INSERT INTO `client_additional_items` (`id`, `main_item_no`, `client_id`, `child_item_no`, `quantity`, `item_relation`, `special_requirement`, `cost_impact`, `created_at`) VALUES
(1, 'FG2000', 'CLIENT_001', 'CLIENT_001_001', 1, 'I', 'Anti-corrosion coating required for automotive environment', 8.50, '2025-06-03 09:15:07'),
(2, 'FG2000', 'CLIENT_001', 'CLIENT_001_002', 2, 'I', 'Special automotive grade gaskets', 4.50, '2025-06-03 09:15:07'),
(3, 'FG2001', 'CLIENT_001', 'CLIENT_001_001', 1, 'I', 'Anti-corrosion coating required for automotive environment', 8.50, '2025-06-03 09:15:07'),
(4, 'FG2001', 'CLIENT_001', 'CLIENT_001_002', 2, 'I', 'Special automotive grade gaskets', 4.50, '2025-06-03 09:15:07'),
(5, 'FG2002', 'CLIENT_001', 'CLIENT_001_001', 1, 'I', 'Anti-corrosion coating required for automotive environment', 8.50, '2025-06-03 09:15:07'),
(6, 'FG2002', 'CLIENT_001', 'CLIENT_001_003', 1, 'I', 'Vibration dampener for automotive use', 3.75, '2025-06-03 09:15:07'),
(7, 'FG2003', 'CLIENT_001', 'CLIENT_001_001', 1, 'I', 'Anti-corrosion coating required for automotive environment', 8.50, '2025-06-03 09:15:07'),
(8, 'FG2003', 'CLIENT_001', 'CLIENT_001_002', 2, 'I', 'Special automotive grade gaskets', 4.50, '2025-06-03 09:15:07'),
(9, 'FG2000', 'CLIENT_002', 'CLIENT_002_001', 1, 'I', 'ISO 9001 compliance labeling', 0.85, '2025-06-03 09:15:07'),
(10, 'FG2000', 'CLIENT_002', 'CLIENT_002_002', 1, 'I', 'CE marking requirement', 1.25, '2025-06-03 09:15:07'),
(11, 'FG2000', 'CLIENT_002', 'CLIENT_002_003', 1, 'I', 'German documentation required', 2.50, '2025-06-03 09:15:07'),
(12, 'FG2001', 'CLIENT_002', 'CLIENT_002_001', 1, 'I', 'ISO 9001 compliance labeling', 0.85, '2025-06-03 09:15:07'),
(13, 'FG2001', 'CLIENT_002', 'CLIENT_002_002', 1, 'I', 'CE marking requirement', 1.25, '2025-06-03 09:15:07'),
(14, 'FG2001', 'CLIENT_002', 'CLIENT_002_004', 1, 'I', 'Metric fasteners for EU standards', 3.25, '2025-06-03 09:15:07'),
(15, 'FG2003', 'CLIENT_002', 'CLIENT_002_001', 1, 'I', 'ISO 9001 compliance labeling', 0.85, '2025-06-03 09:15:07'),
(16, 'FG2003', 'CLIENT_002', 'CLIENT_002_002', 1, 'I', 'CE marking requirement', 1.25, '2025-06-03 09:15:07'),
(17, 'FG2003', 'CLIENT_002', 'CLIENT_002_003', 1, 'I', 'German documentation required', 2.50, '2025-06-03 09:15:07'),
(18, 'FG2000', 'CLIENT_003', 'CLIENT_003_001', 1, 'I', 'JIS standard compliance', 1.50, '2025-06-03 09:15:07'),
(19, 'FG2000', 'CLIENT_003', 'CLIENT_003_002', 1, 'I', 'Japanese documentation', 4.75, '2025-06-03 09:15:07'),
(20, 'FG2001', 'CLIENT_003', 'CLIENT_003_001', 1, 'I', 'JIS standard compliance', 1.50, '2025-06-03 09:15:07'),
(21, 'FG2001', 'CLIENT_003', 'CLIENT_003_003', 1, 'I', 'Seismic safety requirement', 12.50, '2025-06-03 09:15:07'),
(22, 'FG2006', 'CLIENT_003', 'CLIENT_003_001', 1, 'I', 'JIS standard compliance', 1.50, '2025-06-03 09:15:07'),
(23, 'FG2006', 'CLIENT_003', 'CLIENT_003_002', 1, 'I', 'Japanese documentation', 4.75, '2025-06-03 09:15:07'),
(24, 'FG2006', 'CLIENT_003', 'CLIENT_003_003', 1, 'I', 'Seismic safety requirement', 12.50, '2025-06-03 09:15:07'),
(25, 'FG2000', 'CLIENT_004', 'CLIENT_004_001', 1, 'I', 'High temperature environment protection', 6.25, '2025-06-03 09:15:07'),
(26, 'FG2000', 'CLIENT_004', 'CLIENT_004_002', 1, 'I', 'Sand and dust protection', 4.50, '2025-06-03 09:15:07'),
(27, 'FG2002', 'CLIENT_004', 'CLIENT_004_001', 1, 'I', 'High temperature environment protection', 6.25, '2025-06-03 09:15:07'),
(28, 'FG2002', 'CLIENT_004', 'CLIENT_004_003', 1, 'I', 'Arabic documentation', 3.25, '2025-06-03 09:15:07'),
(29, 'FG2005', 'CLIENT_004', 'CLIENT_004_001', 1, 'I', 'High temperature environment protection', 6.25, '2025-06-03 09:15:07'),
(30, 'FG2005', 'CLIENT_004', 'CLIENT_004_002', 1, 'I', 'Sand and dust protection', 4.50, '2025-06-03 09:15:07'),
(31, 'FG2001', 'CLIENT_005', 'CLIENT_005_001', 1, 'I', 'Tropical climate protection', 7.75, '2025-06-03 09:15:07'),
(32, 'FG2001', 'CLIENT_005', 'CLIENT_005_002', 1, 'I', 'Corrosion inhibitor for coastal areas', 5.50, '2025-06-03 09:15:07'),
(33, 'FG2002', 'CLIENT_005', 'CLIENT_005_001', 1, 'I', 'Tropical climate protection', 7.75, '2025-06-03 09:15:07'),
(34, 'FG2002', 'CLIENT_005', 'CLIENT_005_003', 1, 'I', 'Portuguese documentation', 2.25, '2025-06-03 09:15:07'),
(35, 'FG2008', 'CLIENT_005', 'CLIENT_005_001', 1, 'I', 'Tropical climate protection', 7.75, '2025-06-03 09:15:07'),
(36, 'FG2008', 'CLIENT_005', 'CLIENT_005_002', 1, 'I', 'Corrosion inhibitor for coastal areas', 5.50, '2025-06-03 09:15:07'),
(37, 'FG2008', 'CLIENT_005', 'CLIENT_005_003', 1, 'I', 'Portuguese documentation', 2.25, '2025-06-03 09:15:07');

-- --------------------------------------------------------

--
-- Table structure for table `common_items`
--

CREATE TABLE `common_items` (
  `id` int(11) NOT NULL,
  `child_item_no` varchar(50) NOT NULL,
  `quantity` int(11) NOT NULL DEFAULT 1,
  `item_relation` varchar(10) DEFAULT 'I',
  `description` text DEFAULT NULL,
  `is_critical` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `common_items`
--

INSERT INTO `common_items` (`id`, `child_item_no`, `quantity`, `item_relation`, `description`, `is_critical`, `created_at`) VALUES
(1, 'COM_001', 1, 'I', 'Essential for all cylinder operations', 1, '2025-06-03 09:15:07'),
(2, 'COM_002', 1, 'I', 'Essential for all cylinder operations', 1, '2025-06-03 09:15:07'),
(3, 'COM_003', 1, 'I', 'Required for proper spring tension', 1, '2025-06-03 09:15:07'),
(4, 'COM_004', 1, 'I', 'Required for proper spring tension', 1, '2025-06-03 09:15:07'),
(5, 'COM_005', 1, 'I', 'Core assembly component', 1, '2025-06-03 09:15:07'),
(6, 'COM_006', 1, 'I', 'Cam mechanism for turning operation', 1, '2025-06-03 09:15:07'),
(7, 'COM_007', 2, 'I', 'Retention clips for assembly', 0, '2025-06-03 09:15:07'),
(8, 'COM_008', 4, 'I', 'Standard mounting hardware', 0, '2025-06-03 09:15:07'),
(9, 'COM_009', 1, 'I', 'Cylinder plug assembly', 1, '2025-06-03 09:15:07'),
(10, 'COM_010', 1, 'I', 'Security feature for all cylinders', 1, '2025-06-03 09:15:07');

-- --------------------------------------------------------

--
-- Stand-in structure for view `complete_bom_view`
-- (See below for the actual view)
--
CREATE TABLE `complete_bom_view` (
`main_item_no` varchar(50)
,`main_item_name` varchar(255)
,`client_id` varchar(50)
,`item_type` varchar(17)
,`child_item_no` varchar(50)
,`child_item_name` varchar(255)
,`quantity` int(11)
,`item_relation` varchar(10)
,`sort_order` int(1)
,`standard_cost` decimal(10,2)
,`line_total` decimal(20,2)
);

-- --------------------------------------------------------

--
-- Table structure for table `main_items`
--

CREATE TABLE `main_items` (
  `id` int(11) NOT NULL,
  `item_no` varchar(50) NOT NULL,
  `item_name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `category` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `main_items`
--

INSERT INTO `main_items` (`id`, `item_no`, `item_name`, `description`, `category`, `created_at`, `updated_at`) VALUES
(1, 'FG2000', '70MM EURO PROFILE CYLINDER BRASS AB', 'Standard 70mm Euro profile cylinder with antique brass finish', 'EURO_CYLINDERS', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(2, 'FG2001', '70MM EURO PROFILE CYLINDER BRASS AC', 'Standard 70mm Euro profile cylinder with antique copper finish', 'EURO_CYLINDERS', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(3, 'FG2002', '70MM EURO PROFILE CYLINDER BRASS BLACK', 'Standard 70mm Euro profile cylinder with black finish', 'EURO_CYLINDERS', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(4, 'FG2003', '80MM EURO PROFILE CYLINDER BRASS AB', 'Standard 80mm Euro profile cylinder with antique brass finish', 'EURO_CYLINDERS', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(5, 'FG2004', '80MM EURO PROFILE CYLINDER BRASS AC', 'Standard 80mm Euro profile cylinder with antique copper finish', 'EURO_CYLINDERS', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(6, 'FG2005', '90MM EURO PROFILE CYLINDER BRASS AB', 'Standard 90mm Euro profile cylinder with antique brass finish', 'EURO_CYLINDERS', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(7, 'FG2006', '70MM THUMB TURN CYLINDER BRASS AB', 'Thumb turn 70mm Euro profile cylinder with antique brass finish', 'THUMB_TURN', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(8, 'FG2007', '80MM THUMB TURN CYLINDER BRASS AB', 'Thumb turn 80mm Euro profile cylinder with antique brass finish', 'THUMB_TURN', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(9, 'FG2008', '70MM KEYED ALIKE CYLINDER BRASS AB', 'Keyed alike 70mm Euro profile cylinder with antique brass finish', 'KEYED_ALIKE', '2025-06-03 09:15:07', '2025-06-03 09:15:07'),
(10, 'FG2009', '80MM KEYED ALIKE CYLINDER BRASS AB', 'Keyed alike 80mm Euro profile cylinder with antique brass finish', 'KEYED_ALIKE', '2025-06-03 09:15:07', '2025-06-03 09:15:07');

-- --------------------------------------------------------

--
-- Table structure for table `main_item_specific_items`
--

CREATE TABLE `main_item_specific_items` (
  `id` int(11) NOT NULL,
  `main_item_no` varchar(50) NOT NULL,
  `child_item_no` varchar(50) NOT NULL,
  `quantity` int(11) NOT NULL DEFAULT 1,
  `item_relation` varchar(10) DEFAULT 'I',
  `position` varchar(50) DEFAULT NULL,
  `is_optional` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `main_item_specific_items`
--

INSERT INTO `main_item_specific_items` (`id`, `main_item_no`, `child_item_no`, `quantity`, `item_relation`, `position`, `is_optional`, `created_at`) VALUES
(1, 'FG2000', 'SPEC_70_001', 1, 'I', 'MAIN_BODY', 0, '2025-06-03 09:15:07'),
(2, 'FG2000', 'SPEC_70_004', 1, 'I', 'CORE_ASSEMBLY', 0, '2025-06-03 09:15:07'),
(3, 'FG2001', 'SPEC_70_002', 1, 'I', 'MAIN_BODY', 0, '2025-06-03 09:15:07'),
(4, 'FG2001', 'SPEC_70_005', 1, 'I', 'CORE_ASSEMBLY', 0, '2025-06-03 09:15:07'),
(5, 'FG2002', 'SPEC_70_003', 1, 'I', 'MAIN_BODY', 0, '2025-06-03 09:15:07'),
(6, 'FG2002', 'SPEC_70_006', 1, 'I', 'CORE_ASSEMBLY', 0, '2025-06-03 09:15:07'),
(7, 'FG2003', 'SPEC_80_001', 1, 'I', 'MAIN_BODY', 0, '2025-06-03 09:15:07'),
(8, 'FG2003', 'SPEC_80_003', 1, 'I', 'CORE_ASSEMBLY', 0, '2025-06-03 09:15:07'),
(9, 'FG2004', 'SPEC_80_002', 1, 'I', 'MAIN_BODY', 0, '2025-06-03 09:15:07'),
(10, 'FG2004', 'SPEC_80_004', 1, 'I', 'CORE_ASSEMBLY', 0, '2025-06-03 09:15:07'),
(11, 'FG2005', 'SPEC_90_001', 1, 'I', 'MAIN_BODY', 0, '2025-06-03 09:15:07'),
(12, 'FG2005', 'SPEC_90_002', 1, 'I', 'CORE_ASSEMBLY', 0, '2025-06-03 09:15:07'),
(13, 'FG2006', 'SPEC_70_001', 1, 'I', 'MAIN_BODY', 0, '2025-06-03 09:15:07'),
(14, 'FG2006', 'SPEC_70_004', 1, 'I', 'CORE_ASSEMBLY', 0, '2025-06-03 09:15:07'),
(15, 'FG2006', 'SPEC_TT_001', 1, 'I', 'THUMB_TURN_KNOB', 0, '2025-06-03 09:15:07'),
(16, 'FG2006', 'SPEC_TT_002', 1, 'I', 'THUMB_MECHANISM', 0, '2025-06-03 09:15:07'),
(17, 'FG2007', 'SPEC_80_001', 1, 'I', 'MAIN_BODY', 0, '2025-06-03 09:15:07'),
(18, 'FG2007', 'SPEC_80_003', 1, 'I', 'CORE_ASSEMBLY', 0, '2025-06-03 09:15:07'),
(19, 'FG2007', 'SPEC_TT_001', 1, 'I', 'THUMB_TURN_KNOB', 0, '2025-06-03 09:15:07'),
(20, 'FG2007', 'SPEC_TT_002', 1, 'I', 'THUMB_MECHANISM', 0, '2025-06-03 09:15:07'),
(21, 'FG2008', 'SPEC_70_001', 1, 'I', 'MAIN_BODY', 0, '2025-06-03 09:15:07'),
(22, 'FG2008', 'SPEC_70_004', 1, 'I', 'CORE_ASSEMBLY', 0, '2025-06-03 09:15:07'),
(23, 'FG2008', 'SPEC_KA_001', 1, 'I', 'SPECIAL_PIN_SET', 0, '2025-06-03 09:15:07'),
(24, 'FG2008', 'SPEC_KA_002', 1, 'I', 'MASTER_KEY_CHAMBER', 0, '2025-06-03 09:15:07'),
(25, 'FG2009', 'SPEC_80_001', 1, 'I', 'MAIN_BODY', 0, '2025-06-03 09:15:07'),
(26, 'FG2009', 'SPEC_80_003', 1, 'I', 'CORE_ASSEMBLY', 0, '2025-06-03 09:15:07'),
(27, 'FG2009', 'SPEC_KA_001', 1, 'I', 'SPECIAL_PIN_SET', 0, '2025-06-03 09:15:07'),
(28, 'FG2009', 'SPEC_KA_002', 1, 'I', 'MASTER_KEY_CHAMBER', 0, '2025-06-03 09:15:07');

-- --------------------------------------------------------

--
-- Structure for view `complete_bom_view`
--
DROP TABLE IF EXISTS `complete_bom_view`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `complete_bom_view`  AS SELECT `mi`.`item_no` AS `main_item_no`, `mi`.`item_name` AS `main_item_name`, 'ALL' AS `client_id`, 'COMMON' AS `item_type`, `ci_common`.`child_item_no` AS `child_item_no`, `ci_child`.`item_name` AS `child_item_name`, `ci_common`.`quantity` AS `quantity`, `ci_common`.`item_relation` AS `item_relation`, 1 AS `sort_order`, `ci_child`.`standard_cost` AS `standard_cost`, `ci_common`.`quantity`* `ci_child`.`standard_cost` AS `line_total` FROM ((`main_items` `mi` join `common_items` `ci_common`) join `child_items` `ci_child` on(`ci_common`.`child_item_no` = `ci_child`.`item_no`))union all select `mis`.`main_item_no` AS `main_item_no`,`mi`.`item_name` AS `main_item_name`,'ALL' AS `client_id`,'SPECIFIC' AS `item_type`,`mis`.`child_item_no` AS `child_item_no`,`ci`.`item_name` AS `child_item_name`,`mis`.`quantity` AS `quantity`,`mis`.`item_relation` AS `item_relation`,2 AS `sort_order`,`ci`.`standard_cost` AS `standard_cost`,`mis`.`quantity` * `ci`.`standard_cost` AS `line_total` from ((`main_item_specific_items` `mis` join `main_items` `mi` on(`mis`.`main_item_no` = `mi`.`item_no`)) join `child_items` `ci` on(`mis`.`child_item_no` = `ci`.`item_no`)) union all select `cai`.`main_item_no` AS `main_item_no`,`mi`.`item_name` AS `main_item_name`,`cai`.`client_id` AS `client_id`,'CLIENT_ADDITIONAL' AS `item_type`,`cai`.`child_item_no` AS `child_item_no`,`ci`.`item_name` AS `child_item_name`,`cai`.`quantity` AS `quantity`,`cai`.`item_relation` AS `item_relation`,3 AS `sort_order`,`ci`.`standard_cost` AS `standard_cost`,`cai`.`quantity` * `ci`.`standard_cost` AS `line_total` from ((`client_additional_items` `cai` join `main_items` `mi` on(`cai`.`main_item_no` = `mi`.`item_no`)) join `child_items` `ci` on(`cai`.`child_item_no` = `ci`.`item_no`))  ;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `child_items`
--
ALTER TABLE `child_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `item_no` (`item_no`),
  ADD KEY `idx_item_no` (`item_no`),
  ADD KEY `idx_supplier` (`supplier`);

--
-- Indexes for table `clients`
--
ALTER TABLE `clients`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `client_id` (`client_id`),
  ADD KEY `idx_client_id` (`client_id`);

--
-- Indexes for table `client_additional_items`
--
ALTER TABLE `client_additional_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_client_additional` (`main_item_no`,`client_id`,`child_item_no`),
  ADD KEY `child_item_no` (`child_item_no`),
  ADD KEY `idx_main_client` (`main_item_no`,`client_id`),
  ADD KEY `idx_client_id` (`client_id`);

--
-- Indexes for table `common_items`
--
ALTER TABLE `common_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `child_item_no` (`child_item_no`),
  ADD KEY `idx_child_item` (`child_item_no`);

--
-- Indexes for table `main_items`
--
ALTER TABLE `main_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `item_no` (`item_no`),
  ADD KEY `idx_item_no` (`item_no`),
  ADD KEY `idx_category` (`category`);

--
-- Indexes for table `main_item_specific_items`
--
ALTER TABLE `main_item_specific_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_main_specific` (`main_item_no`,`child_item_no`),
  ADD KEY `idx_main_item` (`main_item_no`),
  ADD KEY `idx_child_item` (`child_item_no`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `child_items`
--
ALTER TABLE `child_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=43;

--
-- AUTO_INCREMENT for table `clients`
--
ALTER TABLE `clients`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `client_additional_items`
--
ALTER TABLE `client_additional_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=38;

--
-- AUTO_INCREMENT for table `common_items`
--
ALTER TABLE `common_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `main_items`
--
ALTER TABLE `main_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `main_item_specific_items`
--
ALTER TABLE `main_item_specific_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=29;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `client_additional_items`
--
ALTER TABLE `client_additional_items`
  ADD CONSTRAINT `client_additional_items_ibfk_1` FOREIGN KEY (`main_item_no`) REFERENCES `main_items` (`item_no`) ON DELETE CASCADE,
  ADD CONSTRAINT `client_additional_items_ibfk_2` FOREIGN KEY (`child_item_no`) REFERENCES `child_items` (`item_no`) ON DELETE CASCADE;

--
-- Constraints for table `common_items`
--
ALTER TABLE `common_items`
  ADD CONSTRAINT `common_items_ibfk_1` FOREIGN KEY (`child_item_no`) REFERENCES `child_items` (`item_no`) ON DELETE CASCADE;

--
-- Constraints for table `main_item_specific_items`
--
ALTER TABLE `main_item_specific_items`
  ADD CONSTRAINT `main_item_specific_items_ibfk_1` FOREIGN KEY (`main_item_no`) REFERENCES `main_items` (`item_no`) ON DELETE CASCADE,
  ADD CONSTRAINT `main_item_specific_items_ibfk_2` FOREIGN KEY (`child_item_no`) REFERENCES `child_items` (`item_no`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
