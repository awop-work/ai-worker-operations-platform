# AWOP テスト・CI軽量化の実施記録

- Worker: coordinator
- Attempt: 手動記録
- Outcome: partial
- Updated At: 2026-11-21T04:20:00Z

## 実行結果

| 対象 | 変更と検証 | PR |
| --- | --- | --- |
| Control Plane 通常CI | 通常の登録2,639→2,587。既存ケース名の欠落0、重複登録53件解消、collectorの回帰検証1件追加。専用Gate登録65件を維持。通常checkとCritical DBが成功 | [#159](https://github.com/awop-work/awop-control-plane/pull/159) |
| Control Plane 手動DB | Foundation 11本、Workflow 17本、Product 33本の登録先を確認。手動CIで通常check、Foundation、Workflowが成功。Productは子タスク再計画1件で失敗し、Request Intakeは専用スキーマでの実行中にキャンセル | [#160](https://github.com/awop-work/awop-control-plane/pull/160)・[手動CI](https://github.com/awop-work/awop-control-plane/actions/runs/44847285901) |
| Control Plane 認可・route | 5ファイルで22件純減。認可拒否前のI/O禁止、review 11 fault、revision、displayの固有経路を維持。クリーンな出力から148件成功 | [#161](https://github.com/awop-work/awop-control-plane/pull/161) |
| Control Plane Git照合 | 4件の不要な準備用Git操作を、公開結果、実ダイジェスト、バイトとモードの観測へ置換。4件成功 | [#162](https://github.com/awop-work/awop-control-plane/pull/162) |
| Control Plane ポリシー | Reservationの7件をR6のlifecycle matrixへ集約し、Mapの役割重複3件をVIEWERで代表化。59件成功。CLIとProtocolの候補は維持 | [#163](https://github.com/awop-work/awop-control-plane/pull/163) |
| Control Plane Queue | 3件純減。実DB barrierのwinnerとloser、outboxの全フィールドとreplay lookupを既存の検証へ移管。専用PostgreSQLで17件成功、skip 0 | [#164](https://github.com/awop-work/awop-control-plane/pull/164) |
| Control Plane Contract | 不正scopeと無関係フィールドの2件を、トランザクション未開始を保証する既存unitへ移管。unit 23件、専用DB 10件成功。旧Executionの入力差は保持 | [#165](https://github.com/awop-work/awop-control-plane/pull/165) |
| Control Plane Protocol契約 | 全必須項目の欠落を現在の固定Protocolへ移管して1件純減。固定版262件、消費側6件、生成validatorのバイト一致を確認 | [#166](https://github.com/awop-work/awop-control-plane/pull/166) |
| Control Plane Project作成 | Repository省略時の0件と、失敗時にAuditを含む8種類のDB行が残らない観測を既存実DBへ移管して2件純減。実DB 7件、unit 8件成功 | [#167](https://github.com/awop-work/awop-control-plane/pull/167) |
| Web 通常CI | 固有704件を維持し、承認スコープの重複36件を解消。通常checkが成功 | [#54](https://github.com/awop-work/awop-web/pull/54) |
| Web ケース統合 | Request作成・会話・承認それぞれの不透明な409を保持。4件純減。MapのAPIエラー変換とTaskリンクのアクセシブルラベルを観測する各ケースは保持。通常checkが成功 | [#55](https://github.com/awop-work/awop-web/pull/55) |
| Protocol | 2 Map・UTF-8・64 MiBと+1 byteの拒否を保持。型契約とruntime255件が成功。3件純減 | [#21](https://github.com/awop-work/awop-protocol/pull/21) |
| Docs PR検証 | staging・productionの共通パスで配布検証を1回へ統合。125件成功。手動配布前のvalidateと環境条件を保持 | [#257](https://github.com/awop-work/ai-worker-operations-platform/pull/257) |
| Docs migration | 3件純減。CLI拒否、検証前の確認やリセットを禁止する観測を既存ケースに移管。対象30件と配布CIが成功 | [#258](https://github.com/awop-work/ai-worker-operations-platform/pull/258) |
| Docs ローカルHTTPS | 正常RSA2048証明書の生成を4回から1回へ。ケースごとに別ファイルを使用。local:test 24件成功 | [#259](https://github.com/awop-work/ai-worker-operations-platform/pull/259) |
| Runner C7・uninstall | 不要なGit準備を省略し、自己削除fixtureからテスト生成物のコピーを外した。対象39件が成功。通常CIはunit 11件失敗で後続未実行 | [#58](https://github.com/awop-work/awop-runner/pull/58) |
| Runner resource probe | 6件の同一policyの実probeを共有。テストfixtureの観測窓を5秒、CPU上限を1秒に設定。ローカルで対象31件と単独選択1件が成功。CIはunit 8件失敗で後続未実行 | [#59](https://github.com/awop-work/awop-runner/pull/59) |
| Runner HTTP・IPC | 共通入力、応答形状、plain Errorの重複を17件削減。HTTP各操作のwireと終端固有の拒否、IPCでの偽装拒否を維持。75件成功 | [#60](https://github.com/awop-work/awop-runner/pull/60) |
| Runner Git fixture | 16件でcheckout全体のcloneを小型の実Git fixtureに置換。19件のうち、実プロセスを使う2件は作業ディレクトリの条件をそろえた再検証で成功 | [#61](https://github.com/awop-work/awop-runner/pull/61) |
| Runner 非Guest Swift | 同一入力のSwiftビルドを3回から1回にした。ケースごとに別の実行ファイルと作業先を使用。実Swiftの3件とR9の単独起動、テスト用ad hoc署名が成功 | [#62](https://github.com/awop-work/awop-runner/pull/62) |
| Runner outage | 1秒の実待機をテストの制御タイマーへ置換。abort、元のサービスの復旧、割り込みリスナーの解放を維持。21件成功 | [#63](https://github.com/awop-work/awop-runner/pull/63) |
| Runner 合成署名 | 合成署名の1件を既存unitへ移管。Exact entitlement、wildcardの認可、その他の署名観測を維持。unit 13件、未署名DMG生成1件が成功 | [#64](https://github.com/awop-work/awop-runner/pull/64) |
| Runner checkpoint時計 | テスト専用時計の自己検証1件を削減。実checkpointの8件が成功 | [#65](https://github.com/awop-work/awop-runner/pull/65) |
| Runner Intake診断 | 両providerの16件を、8種の直接validatorと実process 2件に集約。6件純減。非漏洩、送信拒否、SAFE_STOPPEDを維持し72件成功 | [#66](https://github.com/awop-work/awop-runner/pull/66) |
| Runner uninstall／Keychain | 既存下位テストにHTTP 301を追加し、上位のpending・非削除・成功retryは200で代表化。Data Protectionのdelete shapeを既存テストへ移管。6件純減、41件成功 | [#67](https://github.com/awop-work/awop-runner/pull/67) |
| Runner Impact | 同一parserの拒否4件と、同一readerで復元するMap理由4件を既存テストへ集約。両providerの実プロセス・readonly・replay・cleanupを維持。55件成功、skip 0 | [#68](https://github.com/awop-work/awop-runner/pull/68) |

固有ケースの純減は89件。内訳はControl Plane 40件、Runner 39件、Web 4件、Protocol 3件、Docs 3件。通常実行の重複登録とDocsのworkflow重複は別集計とした。

## Findings

- 単一の成功jobの計測は、Control Plane通常check 10分46秒、Web 2分30秒、Protocol 57秒、Docs共通validate 4分11秒。同条件の反復測定は未実施。
- Control Plane #159の通常checkとCritical DBのRunner占有は合計21分4秒。最初のjob開始から両方の終了まで21分7秒。通常check単体は暫定目標より46秒長かった。
- Protocolの64 MiB境界だけを同じコンパイル成果物、Node 24、ARM64で3対比較。成功した2登録と1登録のローカル中央値は36.2秒と13.0秒。CI全体の短縮時間には算入していない。
- Control Planeのローカル計測では、control-plane-testsの型検査80.84秒、出力11.54秒、alias変換7.89秒。別の環境で測ったジョブ時間に加算しない。
- 手動DB CIのgroup別ビルドはFoundation 2分53秒、Workflow 1分27秒、Product 2分20秒で成功。同条件の従来ビルドとの比較値は未確定。
- Runnerの実probeでは、既定の2.2秒でCPU上限に達したことを観測できず、同じ1秒のCPU上限を5秒の観測窓で確認した。unitの失敗にはnative Hostの失敗も含まれる。
- Productゲートの `CLAIM_RESERVATION_INELIGIBLE` は、専用のループバックPostgreSQLで従来・縮小ビルドの両方から再現した。対象7件中6件成功。失敗した1件は既存のWAITINGタスクの受領判定で停止した。手動CIの追加起動は行っていない。
- Request Intakeは変更前のローカル専用Gateでも失敗した。既存Gateは診断内容を非表示にするため、この実行だけでは原因を特定できない。現行の未回答draftケースを残した。
- Runner #58〜#68の通常CIは失敗。最新の#68はunitステップで停止し、後続integrationは未実行。通常CI全体の所要時間は確定できない。
- Control Plane #159〜#164と#167は通常checkとCritical DBが成功。#165と#166は通常checkが成功し、Critical DBが失敗。
- #165は最初のCritical DB 102件が成功。Result continuationの「Scope stop」で `Queue persistence invariant violated` が発生し、11件中10件が成功した。ローカルの専用DB比較は変更前11件成功、PR版10件成功・同じ1件失敗。差分は別のテスト2ファイルで、失敗との関係は確定していない。変更前の単独診断では失敗を再現しなかった。
- #166は最初のCritical DBが103件中96件成功、7件失敗。Result continuationは未実行。失敗ケースの原因は未特定。
- GitHubのリポジトリ単位の照会では、Runnerに利用可能なself-hosted macOS ARM64は1台。Control Planeはリポジトリ個別登録0台で、履歴で異なるRunner名を確認したものの組織共有Runnerの同時実行余力は確認できなかった。並列構成は維持した。
- `docs/dev/task-workflow-continuity-validation-20261008.md` にAWOP-12-02の隔離Git fixtureが記載されているため、撤去候補は維持した。
- Runnerの残るnative準備8候補は、CLIの最適化フラグやUIごとのSwift harnessが異なるため、現行のビルドを保持した。

## 維持した候補と残る検証

- Control Plane 6件は、未回答draftの専用Gate、旧Execution入力の形状差、CLI代替テストの通常CI接続、Protocolのversionと秘密値のmutation差により維持した。計画で別に指定された保留5件も維持した。
- Runner 5件は隔離Git fixtureのrunbook参照が残るため維持した。Web 2件はMapの公開APIエラー変換と、リンクのアクセシブルラベルを引き続き観測するため維持した。
- 手動DB CIで停止したProduct後続ケースとキャンセルされたRequest Intake、Control Plane #165・#166のCritical DB、Runnerの通常CI全体は成功未確認。既存のGateとRequired Checkを維持した。
