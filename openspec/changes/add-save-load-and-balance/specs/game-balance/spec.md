# Spec Delta

## Purpose

Keeps the game's numbers tunable in one place and measurable: a single balance config, a way to play scripted games faster than real time, and the pacing targets the numbers are tuned to.

## ADDED Requirements

### Requirement: One balance config
Every tunable number that sets pacing or money (work durations, growth times, prices, costs, loan terms, truck price, contract payouts, capacities) SHALL come from a single balance config, not from numbers written inside game rules.

#### Scenario: Changing a value changes behavior
- **GIVEN** the balance config sets a bed tile to take 20 minutes to dig
- **WHEN** that value is changed to 40 and a new game is simulated
- **THEN** digging a tile takes 40 minutes
- **AND** no other file needs to change

### Requirement: Headless runs
The game SHALL be able to simulate a game for a given number of in-game days without rendering or real-time waiting, driven by a scripted strategy, and report the result.

#### Scenario: Report cash over time
- **WHEN** a strategy is run for 30 days
- **THEN** the report lists the cash at the start of each day
- **AND** states the day the game ended in bankruptcy, if it did

#### Scenario: Same seed, same report
- **WHEN** the same strategy is run twice with the same seed and days
- **THEN** both reports are identical

### Requirement: Scripted strategies
The runner SHALL provide at least three strategies: do nothing, stand only (restock the stand and nothing else), and a reasonable player (builds and plants beds, restocks the stand, buys the truck and takes contracts).

#### Scenario: Do nothing
- **WHEN** the do-nothing strategy runs
- **THEN** the player issues no commands except unpausing and speed changes

### Requirement: Pacing targets
The balance config SHALL be tuned so that the strategies meet the pacing targets, and an automated check SHALL fail when they are missed.

#### Scenario: Doing nothing leads to bankruptcy
- **WHEN** the do-nothing strategy runs
- **THEN** the game ends in bankruptcy between day 14 and day 21

#### Scenario: Truck is earned
- **WHEN** the reasonable-player strategy runs
- **THEN** it can afford the truck between day 20 and day 30

#### Scenario: First contract
- **WHEN** the reasonable-player strategy runs
- **THEN** it completes its first contract between day 30 and day 40
