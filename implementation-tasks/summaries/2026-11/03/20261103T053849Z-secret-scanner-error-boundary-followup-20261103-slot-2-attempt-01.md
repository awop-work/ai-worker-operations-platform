# secret-scanner-error-boundary-followup-20261103 実行Summary

- Task: secret-scanner-error-boundary-followup-20261103
- Worker: slot-2
- Attempt: 86550611-40b3-41d4-9d01-d98eafdd2a89
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-03T05:38:49.037Z

## 実行結果

Scanner の artificial Error は、検査・送信の境界で必要な分類を明示的な結果に移し、入力・設定の不正には安全な組み込み Error を使うことで置き換えられる。隔離から修正・再送までの実運用配線には既存の未充足箇所があり、この置換とは別に扱う必要がある。

## 変更Path

- なし

## 検証

- 読み取りによる要件・実装・テスト・CI の照合: 実施。契約に従い、テスト、ネットワーク、Socket、DB、ファイル変更は実行していない。
- 変更後の推奨局所検証: npm run typecheck、対象 unit tests、git diff --check: 未実行。Scanner、composition、retry、redaction、execution queue、automatic artifact snapshot の対象テストを含める。
- 最終 Snapshot の推奨検証: npm test、npm run build、npm run test:integration: 未実行。特に tests/integration/awop-05-11-c2-task-transport.test.ts の実行を確認する。CI は .github/workflows/ci.yml で compiled integration tests を実行する。

## Findings

- 報告（未検証）: 【要件】requirements/09-interface-and-artifacts.md:222 は送信直前に本文・Metadata・添付を検査し、:224 は検出時または検査不能時に Local Runner へ隔離して送信せず、伏字確認・修正後に再送できることを要求する。:226-228 は必須 Artifact の工程移行を検査・送信完了まで止め、Queue 満杯時は待機することを要求する。
- 報告（未検証）: 【観察：Scanner】src/artifacts/artifact-secret-scanner.ts:41-46 の factory は code と optional field を付けた tagged Error を作る。:264 以降の入力・設定検証、:824 の送信失敗、:955 の Queue 失敗で使用する。serializeMetadata の :424 は同一タグだけを再送出し、それ以外を安全な入力エラーに変換する。field を実行時の分岐に使う消費者は調査範囲に見当たらず、code とタグは後述の分岐とテストが消費する。
- 報告（未検証）: 【観察：検査と隔離】src/artifacts/artifact-secret-scanner.ts:786-906 では detector 例外・不正な findings を DETECTOR_FAILED、Queue 拒否を QUEUE_FAILED として隔離する。検出は DETECTED、隔離失敗は送信不可の QUARANTINE_FAILED と quarantined=false を返す。scan の不正 Queue 結果も隔離する。prepareArtifact の入力不正は Queue より前に例外となり、隔離されない。tests/unit/awop-09-09-secret-scan-quarantine.test.ts:163,183 はこの入力拒否を検証する。
- 報告（未検証）: 【観察：送信と識別】src/artifacts/artifact-secret-scanner.ts:909-955 の scanAndSend は Queue 内で検査し、PASSED のときだけ送信する。送信コールバックの失敗を SEND_FAILED tagged Error に変え、外側 catch はそのタグと code を使って Queue 失敗による隔離と区別する。sendScanned は Scanner tagged Error 全般を再送出し、その他を QUEUE_FAILED に変換する。単にすべての Error を同じ組み込み Error に置き換えると、この区別が失われる。
- 報告（未検証）: 【観察：retry と composition】src/artifacts/artifact-secret-send-retry-support.ts:666 と artifact-secret-send-retry.ts:213,543 は Scanner の INPUT_INVALID／CONFIGURATION_INVALID だけを識別して即時再送出し、その他を制限付き retry または blocked に変える。scanAndSend 経路では送信開始を lastSendable で判別し、送信失敗で再スキャンしない。検出は即停止し、FAILED は上限まで再検査する。送信成功は Artifact ID ごとに直列化・メモリ内で重複抑止する。artifact-secret-composition.ts:447-455 は Scanner または retry の tagged Error を安全な設定 Error に変換する。retry-support.ts:595 の送信試行枯渇用 Error factory も、この経路での人工的な Error である。
- 報告（未検証）: 【観察：実 Queue】src/execution/execution-slots-queue.ts:529-550,607-641 は専用の並行数制限付き FIFO を drain し、実行直前に restore generation、Credential、Project 認可を確認する。callback の戻り値または例外は Promise に伝播し、finally で枠を解放する。close は待機項目を拒否するが実行中項目は完了できる。tests/unit/awop-05-05-execution-slots-queue.test.ts は並行数、認可変更、close と独立した heavy slot を検証する。
- 報告（未検証）: 【観察：実運用配線】src/runtime/remote-cancel-production-host.ts:819-836 は実 Queue から Scanner と composition を生成し、RunnerTransportSession に渡す。src/transport/transport-session.ts:767-819 は snapshot と digest を確認して composition 経由で送信し、失敗時は安全な transport エラーにする。tests/integration/awop-05-11-c2-task-transport.test.ts:274 は installed default 構成で正常・検出・Queue 失敗を確認する。:94 の reconnect テストは Session／claim／Heartbeat／Result の復旧であり、Artifact の修正・再送を検証しない。
- 報告（未検証）: 【既存の要件ギャップ】実運用構成は Scanner の既定のメモリ内 quarantine を使い、redaction を composition に渡していない。src 全体の該当呼び出しでは ArtifactSecretRedactionBoundary や ArtifactPreviewShareBoundary の実運用生成が見当たらず、composition の公開 API に rescanAndSend もない。したがって単体テスト上の伏字・候補再検査・再送を、実運用の Task Assignee が利用できるとは確認できない。これは Error 置換前からの要件ギャップであり、今回の最小 refactor に機能実装を混ぜず、別途所有者と受入を定めるべきである。
- 報告（未検証）: 【提案：最小の一体変更】artifact-secret-scanner.ts の scanAndSend／sendScanned と private$sendInsideQueue で、Queue callback 内の送信失敗を明示的な判別可能な結果として返す。Queue 自体の拒否は callback の結果と区別し、scanAndSend では既存どおり隔離する。sendScanned の Queue 失敗は送信失敗と区別できる結果にし、retry 側で従来の試行上限と blocked 判定を維持する。未知の detector、Queue、送信、結果解析の失敗は決して PASSED にせず、既存の fail-closed 処理を維持する。
- 報告（未検証）: 【提案：入力検証と消費者】入力・設定不正のうち retry 側が即時停止する必要があるケースは、Scanner の公開境界で明示的な invalid-input／invalid-configuration 結果として返し、sendArtifactOwned と sendPassedScan がその結果を判定する。内部の検証 helper と constructor の失敗には固定の安全な組み込み Error を使えるが、例外の message・name・identity を分類根拠にしない。serializeMetadata は正規化失敗を一律に安全な入力エラーへ変換できる。composition の Scanner タグ分岐と retry-support の isScannerInputError を更新し、不要になった Scanner code・field・factory・guard を削除する。既存の Scanner 発行 proof とその改ざん検証は Error の識別とは別の送信安全性の仕組みなので維持する。
- 報告（未検証）: 【提案：検証】既存の tests/unit/awop-09-09-secret-scan-quarantine.test.ts、awop-09-09-secret-scanner-retry.test.ts、awop-09-09-secret-scanner-composition.test.ts、awop-09-09-secret-redaction-preview.test.ts の該当 assertion を結果契約に合わせる。Queue 拒否と callback 送信失敗、隔離失敗、入力不正の即時停止、未知の例外、偽造 proof、再スキャン後の送信、重複抑止を検証する。automatic-artifact-snapshot と installed transport integration でも、実 Queue／composition を通じた未検査データの非送信と安全なエラーを確認する。
- 報告（未検証）: 【未解決】送信 callback は成功通知が失われても最大回数まで再試行し、完了記録はプロセス内 Map に限られる。これは既存の挙動であり、対向側の冪等性や再接続後の結果照合は指定された読み取り範囲の証拠だけでは確認できない。今回の Error 置換で送信回数や再試行条件を広げず、曖昧な送信結果の安全性は別途、対象契約と復旧テストで確認する必要がある。

## Follow-up

- なし
