## MODIFIED Requirements

### Requirement: Exempt legacy sheets
A sheet made before this standard MAY be listed as exempt from the conformance check. An exemption SHALL name the sheet and the change that will migrate it, and the check SHALL report exempt sheets rather than skipping them silently. No sheet is exempt once its migrating change is applied.

#### Scenario: Exempt sheet
- **WHEN** a sheet is listed as exempt pending a named change
- **THEN** its stray colours do not fail the check
- **AND** the check output lists the sheet as exempt

#### Scenario: Farmer no longer exempt
- **WHEN** the conformance check runs after `refine-farmer-sprite`
- **THEN** the farmer sheet is checked for palette, alpha and frame size like any other sheet
- **AND** the exempt list is empty
