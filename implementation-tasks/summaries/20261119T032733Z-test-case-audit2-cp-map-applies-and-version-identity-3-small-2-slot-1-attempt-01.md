# test-case-audit2-cp-map-applies-and-version-identity-3-small-2 実行Summary

- Task: test-case-audit2-cp-map-applies-and-version-identity-3-small-2
- Worker: slot-1
- Attempt: d4a54f1a-eed0-48ed-b60a-c13ac7b68117
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:27:33.325Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の14宣言を、現行要件、製品経路、近接テストと照合した。判定は残す8件、削除可4件、代替を統合後に削除可2件。テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts|39|統合後削除可|既存Gateの再評価でRETURN履歴や再提出要件が失われると承認判断の根拠が欠落する。実DBの競合テストは版更新を検証するが、再評価後の履歴保持は検証しない。プロパティ読取順・回数は製品上の要件ではないため、実DBのRETURN後にcreateOrUpdateを呼び、履歴と要件の保持を確認するケースを追加後に削除する。|src/control-server/persistence/map-change-approval-gate-repository.ts:285、src/control-server/persistence/map-change-approval-gate-repository.ts:410、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:278、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:452: 判定済み
- CASE|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts|55|削除可|保存済みreasonのtarget IDがnullでも明示IDのGateを再利用できるというケース。現行生成処理はtargetを保存し、通常の自動検索もChange Set IDの一致を要求する。この特例の受入要件や現行入力を確認できず、読取回数自体も利用者に影響しない。|src/control-server/persistence/map-change-approval-gate-repository.ts:305、src/control-server/persistence/map-change-approval-gate-repository.ts:395、src/control-server/persistence/map-change-approval-gate-repository.ts:426: 判定済み
- CASE|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts|63|削除可|3分類値が不正なcandidateを直接Repositoryに渡す人工的なケース。製品経路ではサーバー側の承認判定がcandidateを生成し、呼出順やProxyの読取回数は外部入力の契約ではない。|src/control-server/persistence/map-change-approval-reader.ts:1174、src/control-server/persistence/map-change-approval-reader.ts:1187、src/control-server/persistence/map-change-approval-gate-repository.ts:177: 判定済み
- CASE|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts|86|残す|明示Gate IDが別Task、別種、終了済み、または別Change SetのGateを指す場合、再利用すると別の判断履歴を書き換える。実DBテストは別Change Setの競合を確認するが、他の状態を網羅しない。読取順のassertionは必要性が低い。|src/control-server/persistence/map-change-approval-reader.ts:1178、src/control-server/persistence/map-change-approval-gate-repository.ts:410、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:514: 判定済み
- CASE|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts|107|残す|保存済み履歴が配列でない場合の上書き防止と、競合で更新件数が0になった場合の失敗を確認する。後者は実DB競合テストに近いが、前者は不正な保存済みJSONによる判断履歴の消失を防ぐ別の条件である。|src/control-server/persistence/map-change-approval-gate-repository.ts:292、src/control-server/persistence/map-change-approval-gate-repository.ts:430、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:499: 判定済み
- CASE|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts|116|削除可|Prismaから取得した保存済みJSON内にSymbolがあるという入力はJSONとして保存できず、このテストの故障条件は通常の保存経路で発生しない。履歴の形が不正な保存可能JSONは107行の別ケースで扱う。|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts:107、tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts:116、src/control-server/persistence/map-change-approval-gate-repository.ts:126: 判定済み
- CASE|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts|122|残す|一意制約競合や直列化競合を状態競合として返せないと、競合時の利用者向け結果が変わる。実DB同時更新テストは競合を確認するが、P2002の分類までは個別に証明しない。偽装Error名の部分だけでは保持根拠にならない。|src/control-server/persistence/map-change-approval-gate-repository.ts:484、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:499: 判定済み
- CASE|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts|134|削除可|対象Gateが存在しない場合の新規作成は、実DBテストが同じRepositoryで作成結果と初期版を検証し、別の実DBテストも候補の紐付けと新規作成を確認する。|src/control-server/persistence/map-change-approval-gate-repository.ts:458、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:263、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:471: 判定済み
- CASE|tests/unit/map-snapshot-confirmed-evidence.test.ts|39|残す|別Repositoryの確定に伴う変更なし版の繰上げでは、確定根拠を新しい版に引き継ぎつつTask所有やContract境界を維持する必要がある。実DBテストは引継ぎと再実行時の件数を検証するが、所有境界と来歴の全項目は照合しない。|requirements/03-request-contract.md:86、requirements/03-request-contract.md:90、src/control-server/persistence/map-snapshot-confirmed-evidence.ts:103、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:3615: 判定済み
- CASE|tests/unit/map-snapshot-confirmed-evidence.test.ts|58|残す|繰上げ先のRepository、世代、基準Commit、ノード等が元の版と異なる場合に根拠をコピーすると、変更された内容を確認済みとして扱う。実DBの正常系はコピー内容を一部確認するが、各不一致の拒否は確認しない。|requirements/03-request-contract.md:90、src/control-server/persistence/map-snapshot-confirmed-evidence.ts:27、src/control-server/persistence/baseline-draft-map-transaction.ts:459、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:3613: 判定済み
- CASE|tests/unit/map-snapshot-confirmed-evidence.test.ts|72|残す|元版に確定根拠がない場合、繰上げ先に確認を捏造しないことが必要。保存可能なnull summaryを持つ根拠は安全な来歴を作れず、失敗時に証拠を作らないことも別途確認する。|requirements/03-request-contract.md:90、src/control-server/persistence/map-snapshot-confirmed-evidence.ts:65、src/control-server/persistence/map-snapshot-confirmed-evidence.ts:109: 判定済み
- CASE|tests/unit/map-snapshot-confirmed-evidence.test.ts|81|残す|承認済み変更を適用したMap版にIntegration根拠を結び付ける際、Taskの証拠がProject所有へ変わると参照範囲が広がる。正常な変更なしコピーのテストとは適用経路と来歴が異なる。|requirements/03-request-contract.md:86、src/control-server/persistence/map-change-set-apply-repository.ts:1403、src/control-server/persistence/map-snapshot-confirmed-evidence.ts:130: 判定済み
- CASE|tests/unit/map-snapshot-confirmed-evidence.test.ts|93|統合後削除可|適用時に一致する確定済み・現行世代のIntegration根拠がない場合は拒否が必要。ただし現テストのfindFirstは条件を評価せずnullを返すため、世代、状態、Task、元版などの検索条件が壊れても検出できない。実DB適用テストに不一致の各根拠を用いた拒否と更新なしの検証を追加してから削除する。|src/control-server/persistence/map-snapshot-confirmed-evidence.ts:74、src/control-server/persistence/map-change-set-apply-repository.ts:1403、tests/unit/map-snapshot-confirmed-evidence.test.ts:31: 判定済み
- CASE|tests/unit/map-snapshot-confirmed-evidence.test.ts|99|残す|繰上げや修復の再実行時、同じ元Evidenceを指す既存コピーの所有者、状態、世代、digest等が異なる場合にそのまま成功扱いすると、不一致な根拠がCurrent Mapに残る。実DBテストは正常な再実行の重複防止のみを確認する。|src/control-server/persistence/map-snapshot-confirmed-evidence.ts:41、src/control-server/persistence/map-snapshot-confirmed-evidence.ts:120、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:3625: 判定済み

## Findings

- 報告（未検証）: HEADが指定コミットと一致することを確認した。ファイル変更、外部接続、DB操作、テスト実行は行っていない。
- 報告（未検証）: CASE中のrequirements参照はspecリポジトリ、その他の参照はcontrol-planeリポジトリを示す。
- 報告（未検証）: 実DBテストは内容を静的に照合したものであり、この作業で成功を検証したものではない。

## Follow-up

- なし
