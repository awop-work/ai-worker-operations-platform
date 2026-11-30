# test-case-audit2-cp-runtime-migration-and-measurement-1-small-1 実行Summary

- Task: test-case-audit2-cp-runtime-migration-and-measurement-1-small-1
- Worker: slot-3
- Attempt: e5af1d4d-003f-4c9c-949d-9bff3a2d3c52
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:41:54.585Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f と HEAD の一致を確認し、指定21宣言を個別に評価した。1件は migration 履歴自体を検証する必要性を判断する証拠が不足している。実DB、実App、外部サービスには接続せず、テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/integration/awop-10-03-c0-backup-generation.test.ts|227|未判定|完成済み migration 履歴が欠けると配置状態を検出するが、履歴名の明示確認が migration deploy と後続の実DB操作に対して独立した運用上の保証として必要か未確認|tests/integration/awop-10-03-c0-backup-generation.test.ts:227; package.json:27: 移行運用で履歴そのものを監査する要件、または同等の履歴検証の有無が必要。
- CASE|tests/integration/awop-10-03-c0-backup-generation.test.ts|254|残す|同一整合点の完全なバックアップだけを復元候補にし、DB・Artifact・削除記録の payload を永続化する。欠落や不完全世代の採用は復元不能や不整合を招く|tests/integration/awop-10-03-c0-backup-generation.test.ts:254; src/control-server/backup/backup-generation-persistence.ts:680; spec:requirements/12-acceptance-scenarios.md:235: 実DBを使う保存・取得と候補選別の検証。
- CASE|tests/integration/awop-10-03-c0-backup-generation.test.ts|355|残す|別Projectのコンテキストでバックアップを読むと拒否される。境界が壊れると他Projectの復元データへアクセスできる|tests/integration/awop-10-03-c0-backup-generation.test.ts:355; src/control-server/backup/backup-generation-persistence.ts:680; tests/unit/awop-10-03-c0-backup-generation.test.ts:534: 近い単体テストは存在するが、こちらは実DBの保存済み行を対象にする。
- CASE|tests/integration/awop-10-03-c0-backup-generation.test.ts|375|残す|Capture由来の証明を失ったコピーを保存しようとした場合、拒否と行未作成を確認する。受け入れると整合性を保証できないデータが保存され得る|tests/integration/awop-10-03-c0-backup-generation.test.ts:375; src/control-server/backup/backup-generation-persistence.ts:680; tests/unit/awop-10-03-c0-backup-generation.test.ts:389: 単体テストはCapture portの境界を扱い、この実DBでの行未作成を代替しない。
- CASE|tests/integration/awop-10-03-c0-backup-generation.test.ts|402|残す|外部保存の承認がない世代の保存メタデータを確認する。誤った承認状態や宛先情報は外部転送の判断を誤らせる|tests/integration/awop-10-03-c0-backup-generation.test.ts:402; src/control-server/backup/backup-generation-persistence.ts:670; tests/unit/awop-10-03-c0-backup-generation.test.ts:796: 単体の転送承認検証と、実DBから返る保存メタデータの検証は異なる。
- CASE|tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts|182|残す|6世代目の成功時に最古の成功世代だけを削除する。削除先の誤りや未削除は復元可能世代または保持数に影響する|tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:182; src/control-server/backup/backup-retention.ts:335; tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:190; spec:requirements/12-acceptance-scenarios.md:235: 近い単体テストは削除計画を確認する。このケースは削除コールバックによる保存集合の変化も確認する。
- CASE|tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts|216|削除可|6世代目の生成が例外で失敗した場合、既存5世代を保持し削除を呼ばない。削除が行われると復元可能世代を失う|tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:216; tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:218; src/control-server/backup/backup-retention.ts:335; spec:requirements/12-acceptance-scenarios.md:235: 代替の単体テストは同じ5世代、生成例外、失敗結果、削除呼び出しゼロを検証する。
- CASE|tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts|243|削除可|成功表示でも合成世代を6世代目として数えると実Captureの最古世代を失う|tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:243; tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:246; src/control-server/backup/backup-generation.ts:704; src/control-server/backup/backup-retention.ts:335: 代替の単体テストは同じ合成世代を返し、失敗、削除ゼロ、削除候補なしと既存成功世代を確認する。
- CASE|tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts|279|残す|手動復元時にDB、削除記録、Artifact本文の順で適用する。順序や本文が壊れると削除済みArtifactの再出現や復元データ破損につながる|tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:279; tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:326; src/control-server/backup/backup-retention.ts:676; spec:requirements/12-acceptance-scenarios.md:235: 近い単体テストは順序と本文の先頭byteを確認するが、このケースはDBとArtifactの本文全体も比較する。
- CASE|tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts|123|残す|世代更新中の外部キー制約失敗で旧世代の降格をロールバックし、復元をunsafeにする。部分更新が残ると世代による失効境界が壊れる|tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:123; src/control-server/backup/backup-restore.ts:272; spec:requirements/12-acceptance-scenarios.md:227: 実DB制約失敗と本番境界のロールバックを観測する。
- CASE|tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts|219|残す|同一トランザクション内の新世代をfenceが読み、前後の世代を拒否する。別接続の古い状態を読めば古い操作の受理や正当な操作の拒否につながる|tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:219; src/control-server/persistence/generation-fence.ts:221; tests/unit/generation-fence.test.ts:40: 単体テストでは実DBのトランザクション可視性を代替できない。
- CASE|tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts|275|残す|復元境界が現在世代を一つだけ次世代に進める。失敗すると復元前の操作の失効に影響する|tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:275; src/control-server/backup/backup-restore.ts:272; spec:requirements/12-acceptance-scenarios.md:227: 制約失敗を扱う123行とは成功経路が異なる。
- CASE|tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts|302|残す|テスト用の世代変更中に例外が起きても元の非ゼロ世代へ戻す。失敗すると後続の実DBテストに残存状態が影響する|tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:68; tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:302: 製品入力ではなく、実DBテストの隔離と後片付けを守る補助コードの検証。
- CASE|tests/integration/awop-10-04-c1-restore-waiting-relogin.test.ts|423|残す|Artifact復元途中で失敗した際、世代を進めずunsafe状態にする。部分復元を成功として公開すると不整合な状態を利用し得る|tests/integration/awop-10-04-c1-restore-waiting-relogin.test.ts:423; src/control-server/backup/backup-restore.ts:272; spec:requirements/12-acceptance-scenarios.md:227: DB制約失敗の123行とは、復元処理途中の失敗位置が異なる。
- CASE|tests/integration/awop-10-04-c1-restore-waiting-relogin.test.ts|468|残す|復元後のTask WAITING、Execution失効、状態履歴を実DBに保存する。いずれかが欠けると利用者の再開判断や古い実行の失効が壊れる|tests/integration/awop-10-04-c1-restore-waiting-relogin.test.ts:468; src/control-server/backup/backup-restore.ts:272; spec:requirements/12-acceptance-scenarios.md:227: 世代番号のみを確認する275行とは永続化対象が異なる。
- CASE|tests/integration/awop-11-02-c0-project-read-503.test.ts|134|残す|異なるサーバーバンドルで生成された認可コンテキストをProject読取経路が受け取る。共有型の識別が壊れると正当な読取が失敗する|tests/integration/awop-11-02-c0-project-read-503.test.ts:134; tests/integration/awop-11-02-c0-project-read-503.test.ts:57; src/control-server/persistence/project-context.ts:1: バンドルごとのモジュール分離を再現し、dashboard・members・settingsの経路を比較する。
- CASE|tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts|44|残す|合成Repositoryの固定CommitからProject作成と初期解析フローを通す。入力構造や製品経路の回帰で初期解析が失敗する|tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts:44; tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:139; .github/workflows/ci.yml:97; spec:requirements/08-maps.md:130: 正式Demoを使う5行は別のソースと環境変数を要求する。CIのDB有効条件はこの調査では確認できておらず、実行されたとみなさない。
- CASE|tests/integration/awop-11-02-c1-local-demo-initial-analysis.test.ts|5|残す|指定の正式Demo baseline Commitで初期解析フローを通す。合成fixtureが通っても実Demoの構造や固定Commitに関する回帰は見逃し得る|tests/integration/awop-11-02-c1-local-demo-initial-analysis.test.ts:5; tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts:44; tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:139: 合成fixtureとは入力が異なる。実DemoとDBを使う実行はしていない。
- CASE|tests/integration/awop-12-02-control-plane-fixture.test.ts|253|残す|計測・障害試験用の関係データを2回初期化し、権限、負例、後片付けを検証する。fixtureの不整合は後続試験の結果や隔離を損なう|tests/integration/awop-12-02-control-plane-fixture.test.ts:253; tests/integration/awop-12-02-control-plane-fixture.test.ts:412; tests/integration/awop-12-04-concurrency-faults.test.ts:200: 製品フロー単独の検証ではなく、実DBを使う後続試験の前提を検証する。
- CASE|tests/integration/awop-12-04-concurrency-faults.test.ts|192|残す|古いExecution Resultを繰り返し送信しても永続的な副作用が変わらないことを確認する。受理すると現在の実行や成果物が古い結果で汚染される|tests/integration/awop-12-04-concurrency-faults.test.ts:192; spec:requirements/12-acceptance-scenarios.md:229: 実DBの永続状態を含む繰り返し拒否の確認。
- CASE|tests/integration/awop-12-05-c0/offline-runner-binding.test.ts|215|残す|割当RunnerがオフラインになったときTaskの紐付けを保持し、同じ利用者の別Runnerを拒否する。自動的に別Runnerへ移ると実行主体や作業状態が変わる|tests/integration/awop-12-05-c0/offline-runner-binding.test.ts:215; tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:468; spec:requirements/01-overview.md:115: 近い単体テストの選択結果に加え、実DBのTask・Execution・Claim・Leaseを確認する。

## Findings

- 報告（未検証）: 削除可とした2件は、同じ入力条件と削除抑止を確認する具体的な代替テストを照合した。
- 報告（未検証）: 残す判定は指定ケースの検証価値を示すもので、全リポジトリに重複が存在しないことの証明ではない。
- 報告（未検証）: migration履歴の明示確認1件は、運用上必要な保証と代替の証拠が不足しているため未判定。

## Follow-up

- migration履歴の監査要件と、CIまたは運用で同じ2件の完了済みmigration履歴を確認する代替があるか確認する。
