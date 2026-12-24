# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-17

### Added

- First version of the Generac MobileLink integration (cloud): one device per generator with status, running, connection, alert level, run hours and battery voltage.
- Scene triggers (status changed, alert, connection changed), scene action (refresh the generators) and a dashboard widget.
- Manifest texts in English, French, German and Spanish; documentation in four languages; cover image.

### Changed

- `@gladysassistant/integration-sdk` is on its latest version (0.16.1).

### Removed

- The template demo devices, the Open-Meteo example and their manifest entries.

[Unreleased]: https://github.com/gboulvin/gladys-generac-mobilelink/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-generac-mobilelink/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-generac-mobilelink/releases/tag/v1.1.0
