-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 04, 2026 at 08:59 AM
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
-- Database: `kuryentealert_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `feeders`
--

CREATE TABLE `feeders` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) NOT NULL,
  `barangays_served` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `feeders`
--

INSERT INTO `feeders` (`id`, `name`, `barangays_served`, `created_at`) VALUES
(1, 'Feeder 1', 'Patag, Poblacion, Igpit', '2026-11-25 09:37:20'),
(2, 'Feeder 2', 'Bonbon, Barra, Malanang', '2026-11-25 09:37:20');

-- --------------------------------------------------------

--
-- Table structure for table `interruptions`
--

CREATE TABLE `interruptions` (
  `id` int(10) UNSIGNED NOT NULL,
  `feeder_id` int(10) UNSIGNED NOT NULL,
  `title` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `scheduled_date` datetime NOT NULL,
  `status` enum('scheduled','ongoing','restored','cancelled') NOT NULL DEFAULT 'scheduled',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `interruptions`
--

INSERT INTO `interruptions` (`id`, `feeder_id`, `title`, `description`, `scheduled_date`, `status`, `created_at`) VALUES
(1, 1, 'Line Maintenance on Feeder 1', 'Transformer inspection and line clearing.', '2026-11-28 08:00:00', 'scheduled', '2026-11-25 09:37:20');

-- --------------------------------------------------------

--
-- Table structure for table `outage_reports`
--

CREATE TABLE `outage_reports` (
  `id` int(10) UNSIGNED NOT NULL,
  `resident_id` int(10) UNSIGNED NOT NULL,
  `interruption_id` int(10) UNSIGNED DEFAULT NULL,
  `barangay` varchar(100) NOT NULL,
  `description` text NOT NULL,
  `status` enum('open','linked_to_interruption','resolved') NOT NULL DEFAULT 'open',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `outage_reports`
--

INSERT INTO `outage_reports` (`id`, `resident_id`, `interruption_id`, `barangay`, `description`, `status`, `created_at`) VALUES
(1, 2, NULL, 'Patag', 'No power in our street since morning.', 'open', '2026-11-25 09:37:20');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `full_name` varchar(120) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('coop_staff','resident') NOT NULL DEFAULT 'resident',
  `barangay` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `email`, `password_hash`, `role`, `barangay`, `created_at`) VALUES
(1, 'Coop Dispatcher', 'staff@kuryentealert.local', '$2y$10$P8h/losZvmFl4wlJUhbyTO5139mYcBa.5HJ621xZ5P3BoP.IpvesG', 'coop_staff', NULL, '2026-11-25 09:37:20'),
(2, 'Juan Dela Cruz', 'juan@kuryentealert.local', '$2y$10$P8h/losZvmFl4wlJUhbyTO5139mYcBa.5HJ621xZ5P3BoP.IpvesG', 'resident', 'Patag', '2026-11-25 09:37:20');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `feeders`
--
ALTER TABLE `feeders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `interruptions`
--
ALTER TABLE `interruptions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_interruptions_feeder` (`feeder_id`);

--
-- Indexes for table `outage_reports`
--
ALTER TABLE `outage_reports`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_reports_resident` (`resident_id`),
  ADD KEY `fk_reports_interruption` (`interruption_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `feeders`
--
ALTER TABLE `feeders`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `interruptions`
--
ALTER TABLE `interruptions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `outage_reports`
--
ALTER TABLE `outage_reports`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `interruptions`
--
ALTER TABLE `interruptions`
  ADD CONSTRAINT `fk_interruptions_feeder` FOREIGN KEY (`feeder_id`) REFERENCES `feeders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `outage_reports`
--
ALTER TABLE `outage_reports`
  ADD CONSTRAINT `fk_reports_interruption` FOREIGN KEY (`interruption_id`) REFERENCES `interruptions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_reports_resident` FOREIGN KEY (`resident_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
