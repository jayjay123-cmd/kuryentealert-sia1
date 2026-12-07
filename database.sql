-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

CREATE TABLE IF NOT EXISTS `feeders` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `barangays_served` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` varchar(120) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('coop_staff','resident') NOT NULL DEFAULT 'resident',
  `barangay` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `interruptions` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `feeder_id` int(10) UNSIGNED NOT NULL,
  `title` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `scheduled_date` datetime NOT NULL,
  `status` enum('scheduled','ongoing','restored','cancelled') NOT NULL DEFAULT 'scheduled',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_interruptions_feeder` (`feeder_id`),
  CONSTRAINT `fk_interruptions_feeder` FOREIGN KEY (`feeder_id`) REFERENCES `feeders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `outage_reports` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `resident_id` int(10) UNSIGNED NOT NULL,
  `interruption_id` int(10) UNSIGNED DEFAULT NULL,
  `barangay` varchar(100) NOT NULL,
  `description` text NOT NULL,
  `status` enum('open','linked_to_interruption','resolved') NOT NULL DEFAULT 'open',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_reports_resident` (`resident_id`),
  KEY `fk_reports_interruption` (`interruption_id`),
  CONSTRAINT `fk_reports_interruption` FOREIGN KEY (`interruption_id`) REFERENCES `interruptions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_reports_resident` FOREIGN KEY (`resident_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT IGNORE INTO `feeders` (`id`, `name`, `barangays_served`, `created_at`) VALUES
(1, 'Feeder 1 - Poblacion & Coastal', 'Poblacion, Barra, Igpit, Patag, Taboc', '2026-11-25 09:37:20'),
(2, 'Feeder 2 - West & Valley', 'Bonbon, Luyongbonbon, Awang, Malanang', '2026-11-25 09:37:20'),
(3, 'Feeder 3 - East & Upland', 'Bagocboc, Cauyonan, Limonda, Nangcaon, Tingalan', '2026-11-25 09:37:20');

INSERT IGNORE INTO `users` (`id`, `full_name`, `email`, `password_hash`, `role`, `barangay`, `created_at`) VALUES
(1, 'Coop Dispatcher', 'staff@kuryentealert.local', '$2y$10$P8h/losZvmFl4wlJUhbyTO5139mYcBa.5HJ621xZ5P3BoP.IpvesG', 'coop_staff', NULL, '2026-11-25 09:37:20'),
(2, 'Juan Dela Cruz', 'juan@kuryentealert.local', '$2y$10$P8h/losZvmFl4wlJUhbyTO5139mYcBa.5HJ621xZ5P3BoP.IpvesG', 'resident', 'Patag', '2026-11-25 09:37:20');

INSERT IGNORE INTO `interruptions` (`id`, `feeder_id`, `title`, `description`, `scheduled_date`, `status`, `created_at`) VALUES
(1, 1, 'Line Maintenance on Feeder 1', 'Transformer inspection and line clearing.', '2026-11-28 08:00:00', 'scheduled', '2026-11-25 09:37:20');

INSERT IGNORE INTO `outage_reports` (`id`, `resident_id`, `interruption_id`, `barangay`, `description`, `status`, `created_at`) VALUES
(1, 2, NULL, 'Patag', 'No power in our street since morning.', 'open', '2026-11-25 09:37:20');

COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;