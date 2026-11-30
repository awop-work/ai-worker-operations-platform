# test-case-audit2-runner-immediate-deletion-04 実行Summary

- Task: test-case-audit2-runner-immediate-deletion-04
- Worker: slot-3
- Attempt: 6854791a-7627-460e-b67e-55d5ea861a93
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T05:26:10.571Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f を確認し、指定30宣言を報告した。現行入口から到達しないテスト専用配線などは削除可とした。実装経路または固定代替の照合が不足するものは未判定とした。静的調査のみで、テストやDB・実機操作は実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。作業ツリーに表示された変更なし。
- 静的照合: 旧台帳、対象宣言、関連実装、近接テスト、要件、package.jsonとCIを確認。CIはUnitとIntegrationの双方を実行する（.github/workflows/ci.yml:72、package.json:21）。
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|252|削除可|第4引数はReflect.applyで人工的に追加され、現行送信入口に対応する引数はない。配送不明後に同一Artifactを再送しない観測は固定代替の123が持つ。|src/transport/transport-session.ts:756、tests/unit/awop-09-09-secret-scanner-retry.test.ts:123: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|385|削除可|実Scannerとテスト専用redactionを手動接続して再検査・送信順を観測する。現行installed Runnerはredactionを渡さず、候補送信入口の製品呼出元も確認されない。将来の入口向け移設は現時点の削除条件ではない。|src/runtime/remote-cancel-production-host.ts:818、src/artifacts/artifact-secret-composition.ts:437、src/artifacts/artifact-secret-send-retry.ts:680: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|413|削除可|候補の本文・metadata・proof変更拒否と完了キャッシュを手動接続した候補経路で観測するが、現行製品からその候補経路への呼出元は確認されない。|src/runtime/remote-cancel-production-host.ts:818、src/artifacts/artifact-secret-send-retry.ts:612、tests/unit/awop-09-09-secret-scanner-retry.test.ts:420: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|448|削除可|未検査候補をsendCandidateへ直接渡すテストで、現行製品にsendCandidateの呼出元はない。直接Artifact送信の検査とは異なる未接続経路の観測。|src/artifacts/artifact-secret-send-retry.ts:612、src/runtime/remote-cancel-production-host.ts:818: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|736|削除可|送信失敗後にScannerがINVALID_INPUTを返すようテストが結果を書き換える。実Scannerは送信後の結果を保持して返し、この矛盾を生成しない。通常の未送信再試行は322で観測する。|src/artifacts/artifact-secret-scanner.ts:1209、src/artifacts/artifact-secret-scanner.ts:1232、tests/unit/awop-09-09-secret-scanner-retry.test.ts:322: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|810|削除可|2回目のScanner応答を手製のINVALID_INPUTに差し替えるケースで、現行Scannerが送信後に同じ矛盾を作る経路はない。通常の未送信再試行は322で確認する。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:815、tests/unit/awop-09-09-secret-scanner-retry.test.ts:322、src/artifacts/artifact-secret-scanner.ts:1209: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|838|削除可|正常入力に対して置換ScannerがINVALID_INPUTを捏造する。実Scannerへの不正入力は678がQueue未投入・送信なしを確認する。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:678、tests/unit/awop-09-09-secret-scanner-retry.test.ts:842、src/artifacts/artifact-secret-scanner.ts:1209: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1113|未判定|認可callback後にProjectまたは世代を変更し、Queueの拒否を人工wrapperで握り潰して本文を隠す。実QueueでProject失効と世代変更の両条件を同じ時点で確認する固定代替を照合しきれていない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1137、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1071、src/execution/execution-slots-queue.ts:744: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1166|未判定|同一Projectでprototypeやdescriptorが異なるrecordに完了済み内容を返さない観測。現行の認可bindingでこのrecord形状が到達し得るか、通常認可の代替が同じ対象差を検査するかを確認しきれていない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1174、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1187、src/artifacts/artifact-secret-send-retry.ts:153: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1342|削除可|別Scannerのproofを返すようscanAndSendだけを差し替えた架空adapterを使用する。installed構成は単一の実Scannerを渡し、この差替えを行わない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1348、src/runtime/remote-cancel-production-host.ts:818、src/artifacts/artifact-secret-scanner.ts:1199: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1363|削除可|別Scannerのactive callbackを注入する手製adapterを使う。現行installed構成は単一実Scannerであり、そのメソッド差替えは実行経路にない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1370、src/runtime/remote-cancel-production-host.ts:818: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1415|削除可|完了済みproofをScannerのactive callback外から返す手製adapterの振る舞いを試す。現行installed構成の実Scannerはこのadapterを使わない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1420、src/runtime/remote-cancel-production-host.ts:818、src/artifacts/artifact-secret-scanner.ts:1223: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1480|削除可|未実行callbackの成功を捏造する置換Scannerに対するSEND_FAILED観測。実ScannerはcallbackなしにSENTを生成しない。固定代替1543も未実行時の未送信と未完了を確認するが、failureCode自体は確認しない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1484、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1543、src/artifacts/artifact-secret-scanner.ts:1223: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1581|削除可|置換Scannerが送信完了前にundefinedを返す状況を作る。実ScannerはpendingSendを待って結果を返すため、このScanner応答の早期確定は現行構成では発生しない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1588、src/artifacts/artifact-secret-scanner.ts:1232、src/artifacts/artifact-secret-scanner.ts:1248: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1625|未判定|Queueが送信失敗後に応答を破損しても再検査せず未送信確定の送信を再試行する観測。installed Queueで同様の応答破損が生じないことと、通常失敗時の再検査回数を固定代替が同条件で確認することを照合しきれていない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1630、tests/unit/awop-09-09-secret-scanner-retry.test.ts:710、src/execution/execution-slots-queue.ts:744: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1662|削除可|実Scannerの失敗応答を置換Scannerがundefinedに書き換える試験で、現行構成に置換Scannerはない。通常の明示的未送信の再試行は322で観測する。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1670、tests/unit/awop-09-09-secret-scanner-retry.test.ts:322、src/runtime/remote-cancel-production-host.ts:818: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1696|削除可|Scannerの送信結果に別scanを後付けする手製adapterによる結果差替えを試す。installed構成は単一実Scannerの結果をそのまま使用する。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1706、src/runtime/remote-cancel-production-host.ts:818、src/artifacts/artifact-secret-scanner.ts:1249: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1733|削除可|separate経路で指定proofを無視し別proofを送る手製sendScannedを使用する。installed構成はメソッドを差し替えず実Scannerを渡す。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1738、src/runtime/remote-cancel-production-host.ts:818: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1793|削除可|実Scannerが発行したproofをProxyで包みbodyの読取値だけを変える手製adapterを使用する。現行構成にこのProxy化はない。通常proofの改変拒否は1753に残る。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1797、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1753、src/runtime/remote-cancel-production-host.ts:818: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1827|削除可|置換Scannerがcallbackを保存し応答後に呼ぶ人工的な経路を試す。実ScannerはQueue処理と保留中送信の完了を待つ。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1833、src/artifacts/artifact-secret-scanner.ts:1223、src/artifacts/artifact-secret-scanner.ts:1247: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1987|削除可|手動接続した候補経路で、wrapped Scannerと別発行元proofを組み合わせる。現行installed Runnerには候補経路もScannerの動的wrapperも接続されない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1990、src/runtime/remote-cancel-production-host.ts:818、src/artifacts/artifact-secret-send-retry.ts:612: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2019|削除可|送信後のScanner応答を置換adapterが破損し、その後の候補経路を拒否する試験。現行installed構成に応答差替えadapterも候補経路もない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2025、src/runtime/remote-cancel-production-host.ts:818、src/artifacts/artifact-secret-send-retry.ts:680: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2102|削除可|候補の完了後にwrapperのScannerを切り替えるテスト専用構成。現行installed構成は単一Scannerで候補再送にも接続されない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2105、src/runtime/remote-cancel-production-host.ts:818: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2128|削除可|候補IDによる再検査と同一Artifactの並行送信、別Artifactの進行を手動接続で観測する。現行installed構成に候補ID再検査の呼出元はない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2144、tests/unit/awop-09-09-secret-scanner-retry.test.ts:2152、src/runtime/remote-cancel-production-host.ts:818: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2168|削除可|手製redaction adapterによる候補ID・本文・proof差替えを試すが、現行installed構成はredactionを設定せず候補送信も呼ばない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2176、src/artifacts/artifact-secret-composition.ts:437、src/runtime/remote-cancel-production-host.ts:818: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2196|削除可|手製redaction adapterが再検査の完了前に戻る状況を作る。現行installed構成にこのadapterや候補再検査の呼出元はない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2212、src/runtime/remote-cancel-production-host.ts:818、src/artifacts/artifact-secret-send-retry.ts:680: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2230|削除可|二つのScannerを入れ子に呼ぶ手製adapterによるcallback差替え。現行installed構成は単一実Scannerを使用する。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2237、src/runtime/remote-cancel-production-host.ts:818: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2254|削除可|認可と送信を別Scannerへ振り分ける手製wrapperを使用する。現行installed構成にその振り分けはない。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2257、src/runtime/remote-cancel-production-host.ts:818: 静的照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|561|未判定|同一Commandへの異なるResult書込をメモリJournalが拒否する観測。本番ファイルJournalは別実装で同じ比較を持つが、製品経路で異なるResultの再書込が生じ得るか、固定代替が同条件を確認するかを照合しきれていない。|tests/unit/awop-09-21-c3-runner-conversation.test.ts:561、src/runtime/runner-conversation.ts:418、src/runtime/runner-conversation.ts:472、src/runtime/runner-conversation-production-host.ts:154: 静的照合
- CASE|tests/unit/awop-09-21-c7-manual-integration.test.ts|239|残す|実ghプロセスが非ゼロ終了した場合にportが例外を出す観測。失敗を正常なPR応答と誤認すると未確認の統合を処理し得る。現テストはWAITING自体を確認せず、終了失敗をverifyManualIntegrationまで接続した同条件の固定代替も未確認。|tests/unit/awop-09-21-c7-manual-integration.test.ts:239、src/repository/manual-integration-verification.ts:489、src/repository/manual-integration-verification.ts:1117、spec:requirements/04-workflow.md:228: 静的照合

## Findings

- 報告（未検証）: 旧台帳が求めた移設を実施済みとは扱っていない。候補送信のテスト専用経路は現行installed Runnerから接続されていないことを根拠に判定した。
- 報告（未検証）: 1113、1166、1625、561は必要な実経路または代替の証拠が不足しており、削除判断には使えない。
- 報告（未検証）: 239は実プロセスの失敗を検出する既存観測を保持する。ただし、それだけでは最終結果がWAITINGになることや秘密値非露出を検証したことにはならない。

## Follow-up

- 未判定の4宣言について、現行実行経路と固定代替の入力・assertionを追加照合する。
