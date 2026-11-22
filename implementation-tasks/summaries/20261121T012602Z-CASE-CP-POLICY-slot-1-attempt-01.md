# CASE-CP-POLICY 実行Summary

- Task: CASE-CP-POLICY
- Worker: slot-1
- Attempt: 5468c6ed-a004-45de-8910-9d7bc7541f4e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-21T01:26:02.134Z

## 実行結果

Reservation の7件と Map の3件を、現行の代替テストへ集約した。CLI と Protocol の候補は維持した。Protocol 候補の固定 pin との個別照合は完了していない。

## 変更Path

- tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts
- tests/project-maps/repository-view.test.ts
- tests/project-maps/viewer-progress.test.ts

## 検証

- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-04-03-r6-task-handoff-integrity.test.ts tests/unit/awop-09-21-c12-d2/cli-availability.test.ts tests/project-maps/repository-view.test.ts tests/project-maps/viewer-progress.test.ts: 成功: 80 tests。R6 と CLI availability の matrix を実行した。
- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts tests/project-maps/repository-view.test.ts tests/project-maps/viewer-progress.test.ts: 成功: 36 tests。
- ./node_modules/.bin/tsc -p [local path omitted] 成功: 対象テストを含む一時設定で型検査。
- git diff --check: 成功。
- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts tests/unit/project-analysis-setup.test.ts tests/project-maps/repository-view.test.ts tests/project-maps/viewer-progress.test.ts: project-analysis-setup.test.ts の実行を中断。変更対象の3ファイルは別途36件すべて成功した。

## Findings

- 報告（未検証）: g016 の旧459#3〜9は、同じ hasConsistentReservationLifecycle を通る R6 の lifecycle matrix に対応する。R7 には missing Task、代表的な lifecycle 不整合、no write、reason getter 非参照および mapper の検証を残した。R6 は通常の control-plane test 対象。
- 報告（未検証）: g141 の RepositoryView の PROJECT_ADMIN・MEMBER と progress の MEMBER の3件を、同じ PROJECT_VIEW 経路の VIEWER ケースへ集約した。whitelist、秘密値の非露出、認可拒否時の Map 読取り禁止は維持した。
- 報告（未検証）: g090 の old-session と stale-heartbeat は、CLI availability matrix の実行成功を確認したが、通常のコンパイル対象に当該ネストしたテストが含まれる証拠を確認できず、両ケースを維持した。
- 報告（未検証）: g095 と g215 は固定 pin 11c5bc6ea5aac5b6b335536417daa01259e966be の owner test に Task Contract の必須項目、review の version・secret 検証があることを確認した。個々の候補との対応と CP 固有境界の照合が未完了のため、削減していない。
- 報告（未検証）: 直接 Jiti 実行時、tsconfig paths を有効化しない試行は alias 解決に失敗した。一時型検査設定の初回試行も node 型定義を解決できず失敗し、typeRoots 修正後に成功した。

## Follow-up

- g095・g215 の各候補を固定 pin の具体的 contract と owner test に照合し、CP 固有の consumer wiring、actor/version、DB 境界を記録する。
- CLI availability matrix を継続 Gate に含めるか確認したうえで、g090 の2件を再判定する。
