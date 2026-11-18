# decision-review-cp-revert-evidence-decisions-remaining 実行Summary

- Task: decision-review-cp-revert-evidence-decisions-remaining
- Worker: slot-1
- Attempt: 40839acb-f093-4c09-88ee-78880c34c7d7
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T18:10:39.920Z

## 実行結果

読み取り専用レビューの結果、今回の条件分割は比較と評価順序を維持している。一方、Revert confirmation と新たに分割された evidence guard に、異なる変更理由を持つ照合をまとめたままの箇所が残る。実行時の不具合は静的調査では確認していない。

## 変更Path

- なし

## 検証

- shasum -a 256 <指定された変更前ファイル> <現行ソース> <R5 unit test>: 3件とも契約記載のハッシュと一致した。変更前 7ede4d48d8fa4276df9b7d6d5f8df11d7f45b5508e4e2b3cc0ebb27ed8e1a858、現行 e8b4dca30d1d8781e45c2c1fc64ee66bbf97f922acbb95564c4f828ecc5fffb6、unit test 2d9f6376c0247968da014bec3961ddd82c913d86e0b400c4a13df27cce821c22。
- diff -u <指定された変更前ファイル> <現行ソース>: 差分は parseEvidence と terminal evaluation の OR 条件を guard に分割した部分のみ。比較式の順序、短絡、同じエラーによる早期終了、判定前の読み取りを静的に維持している。
- 対象コード、Ticket、要件、指定テストの静的照合: テスト、build、DB、外部接続は契約に従い実行していない。実行結果や現在のDB gateの成功は確認できない。

## Findings

- 報告（未検証）: 保守性上の残件: src/control-server/workflow/finalizer/revert-request-terminal.ts:940 は Snapshot の Project／Task 所有関係、repository 一致、source と Revert Snapshot の同一性拒否を一つの判定に混在させている。:965 は candidate と evidence の repository／branch 対応と、target kind ごとの commit／PR 対応をまとめている。:1112 は Request の source identity、Request／evidence／candidate の repository・branch 対応、PR identity を一つの条件で扱う。Revert identity や target 種別の変更時に別の不変条件を同じ OR 列から探す必要があり、照合の追加漏れを招き得る。いずれも現時点で誤受理を確認したという指摘ではない。
- 報告（未検証）: 今回の新しい guard にも意味の異なる照合が残る。:833 は content Snapshot の identity と content digest を、:840 は content の target kind と各 commit SHA をまとめている。各フィールドを個別 guard にする必要はないが、Snapshot identity、content identity、target／commit binding の不変条件が判別できる最小単位に整理することを提案する。:827 の source Snapshot と Revert Request ID も別の識別対象であり、同様に検討対象となる。
- 報告（未検証）: 静的な挙動比較: Project／Task、source Snapshot／Request、content Snapshot／repository／digest、commit／remote target と SHA、Snapshot 対 content および content 間 digest の比較はすべて残り、左からの評価順序も変わっていない。terminal の Snapshot／Request／target 比較は binding の読み取り・必須判定より先にあり、SNAPSHOT_MISMATCH が BINDING_REQUIRED に優先する。
- 報告（未検証）: tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:683 の新しい複数不正ケースは sourceSnapshotId 不一致と binding 欠落を同時に与え、SNAPSHOT_MISMATCH を確認する。Project／Task 不一致や target／content 不一致の各 guard、また property 読み取り順序のすべてを実行で証明するものではない。
- 報告（未検証）: C1 の in-memory integration test は Request 作成、直接 Revert 拒否、確認前の Reservation 保持、確認後の終端、証拠不一致を扱う。R5 unit test は durable binding 必須、readiness、retry と C1 接続を扱う。tests/integration/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:318 の実DBケースは環境条件によって skip されるため、ファイルの存在だけでは現行ソースに対する DB 検証の成功を意味しない。R5 Ticket の過去の Coordinator evidence は、この指定ハッシュに対する今回の実行結果ではない。
- 報告（未検証）: requirements/07-conflict-and-gates.md:333 と C1／R5 Ticket は Revert 統合確認まで Reservation を保持し、直接 base revert を拒否することを要求する。提案は判定の意味の整理に限り、これらの安全条件、親子 Reservation policy、判定の優先順位を変更しない。今回の差分で役割を失った旧経路は確認されず、条件分割だけのためにファイル分割を要求する根拠も確認していない。

## Follow-up

- 残る混合判定を整理する場合は、同じ比較・読み取り順序、短絡、エラー優先順位と Reservation 保持を維持し、既存の C1／R5 ケースと必要な複数不正ケースで確認する。
- 現行ハッシュに対する必須 DB integration と関連チェックは、実行を許可された担当環境で確認する。
