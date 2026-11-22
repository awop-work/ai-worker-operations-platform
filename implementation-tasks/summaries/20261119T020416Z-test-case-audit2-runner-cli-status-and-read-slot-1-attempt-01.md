# test-case-audit2-runner-cli-status-and-read 実行Summary

- Task: test-case-audit2-runner-cli-status-and-read
- Worker: slot-1
- Attempt: 9f30b689-1f2b-45df-9c81-86586f78747f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T02:04:16.580Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定42宣言を読み取り専用で確認した。39宣言は検証対象として残すと判断し、3宣言は公開経路での必要性または代替の確認が不足するため未判定とした。テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|179|残す|両CLIのtask list引数と不正入力を検証する。解析の退行は一覧要求の失敗や誤った対象指定につながる|src/runtime/cli.ts:686、requirements/06-task-assignment.md:29: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|200|残す|両CLIに着手可否、理由、解除条件を表示する。欠落すると利用者が受領可否を判断できない|src/runtime/cli.ts:850、requirements/06-task-assignment.md:29: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|228|未判定|継承taskId getterによる表示失敗を検査する。通常のHTTP JSONに同条件が成立するか、公開CLIでの現実的な混入経路の確認が不足|src/runtime/cli.ts:850、tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts:228: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|250|残す|アクセス拒否応答を理由付きで表示しTask内容を出さない。成功一覧の検証では拒否時の情報露出を検出できない|src/runtime/cli.ts:850、tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts:200、requirements/02-project-access.md:89: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|282|残す|不正な応答やoperation、project、binding、client不一致を標準出力前に拒否する。別要求のTaskを表示する故障を防ぐ|src/runtime/cli.ts:850、src/runtime/cli-task-transport.ts:668: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|317|残す|認証済み一覧要求の送信先、owner、runner、session、clientを確認する。表示側の模擬操作だけでは実HTTP契約の欠落を検出できない|src/runtime/cli-task-transport.ts:557、src/runtime/cli-task-transport.ts:653、requirements/06-task-assignment.md:29: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|360|残す|読取応答待ち中にSessionが変わると旧結果を拒否し再送しない。古いTask一覧の表示を防ぐ|src/runtime/cli-task-transport.ts:472、src/runtime/cli-task-transport.ts:653: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|387|残す|Project指定からBindingを認証付きで解決し、他Projectの応答を拒否する。誤Bindingの一覧要求を防ぐ|src/runtime/cli-task-transport.ts:633、src/runtime/remote-cancel-production-host.ts:2081: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|401|残す|Session未指定なら接続し、関数なら既存Sessionを使い、不正値は安全に失敗する。Shellから一覧に到達できない、または不正Sessionで送信する故障を検出する|src/runtime/main.ts:1050、src/runtime/cli-task-transport.ts:457: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|440|残す|明示、復元、会話Sessionの優先順位を実際の読取要求で確認する。誤ったSessionを使うと一覧が拒否される、または旧Sessionを参照する|src/runtime/main.ts:1050、tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts:471: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|484|未判定|statusでCoordinator状態の読込が失敗するとSession選択前に安全に失敗する。statusにこの状態読込が必要な製品上の理由と代替テストの確認が不足|src/runtime/main.ts:999、tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts:484: 静的照合
- CASE|tests/unit/awop-09-21-c12/cli-availability-report.test.ts|70|残す|認証済みと未認証のCLI状態を公開報告に変換し、adapter情報を含めない。誤変換は利用可否の誤表示につながる|src/runtime/cli-adapters/cli-availability-report.ts:166、requirements/09-interface-and-artifacts.md:154: 静的照合
- CASE|tests/unit/awop-09-21-c12/cli-availability-report.test.ts|90|残す|欠落Adapterとsnapshot読取例外を固定状態に変換し例外内容を送らない。状態不明やローカル情報の漏えいを防ぐ|src/runtime/cli-adapters/cli-availability-report.ts:196、src/runtime/cli-adapters/cli-availability-report.ts:221: 静的照合
- CASE|tests/unit/awop-09-21-c12/cli-availability-report.test.ts|119|残す|両実Adapterの検査前UNKNOWNと検査後AVAILABLEを照合する。固定snapshotの変換テストではAdapterとの接続を検証できない|src/runtime/cli-adapters/cli-availability-report.ts:274、tests/unit/awop-09-21-c12/cli-availability-report.test.ts:70: 静的照合
- CASE|tests/unit/awop-09-21-c12/cli-availability-report.test.ts|158|残す|未知snapshotの通常報告がCLI processを起動しないことを確認する。状態表示だけで予期しないローカル実行が起こる故障を検出する|src/runtime/cli-adapters/cli-availability-report.ts:271、src/runtime/cli-adapters/cli-availability-report.ts:323: 静的照合
- CASE|tests/unit/awop-09-21-c12/cli-availability-report.test.ts|197|残す|snapshot取得中にSessionが切り替わると旧報告を送らない。再接続後に古い利用可否を反映する故障を防ぐ|src/runtime/cli-adapters/cli-availability-report.ts:115、src/runtime/cli-adapters/cli-availability-report.ts:323: 静的照合
- CASE|tests/unit/awop-09-21-c12/cli-availability-report.test.ts|235|残す|同一状態の重複送信を抑えつつ再接続先には再報告する。新Sessionで利用可否が欠落する故障を検出する|src/runtime/cli-adapters/cli-availability-report.ts:126、src/runtime/cli-adapters/cli-availability-report.ts:323: 静的照合
- CASE|tests/unit/awop-09-21-c12/cli-availability-report.test.ts|279|残す|通常の会話利用でUNKNOWNからAVAILABLEに変化した状態を再報告し、同状態は重複送信しない。再接続時の再送とは異なる更新経路|src/runtime/cli-adapters/cli-availability-report.ts:371、tests/unit/awop-09-21-c12/cli-availability-report.test.ts:235: 静的照合
- CASE|tests/unit/awop-09-21-c12/cli-availability-report.test.ts|329|残す|接続時の検査失敗を安全な未設定状態に変換し、以後の通常報告は再検査しない。検査エラーの機密漏えいと誤表示を防ぐ|src/runtime/cli-adapters/cli-availability-report.ts:196、src/runtime/remote-cancel-production-host.ts:1305: 静的照合
- CASE|tests/unit/awop-09-21-c12/cli-availability-report.test.ts|350|残す|検査待機中のgeneration変更で旧結果を捨て、新Sessionでは一度だけ送信する。単なるsnapshot読取中のSession変更とは非同期検査経路が異なる|src/runtime/cli-adapters/cli-availability-report.ts:323、tests/unit/awop-09-21-c12/cli-availability-report.test.ts:197: 静的照合
- CASE|tests/unit/awop-09-21-c12/cli-availability-report.test.ts|373|残す|停止した検査を期限で中断しUNKNOWNを送った後、報告キューが進む。停止したCLI検査で後続状態更新が永久に止まる故障を防ぐ|src/runtime/cli-adapters/cli-availability-report.ts:221、src/runtime/cli-adapters/cli-availability-report.ts:352: 静的照合
- CASE|tests/unit/runner-availability-sync.test.ts|19|未判定|Proxy getterの読取順序と途中で変化する値を検証する。HTTP JSON応答では通常getterを持たず、公開されるparserへの現実的な呼出条件と厳密な読取順が必要な根拠が不足|src/runtime/runner-availability-sync.ts:60、src/runtime/runner-availability-sync.ts:77、tests/unit/runner-availability-sync.test.ts:170: 静的照合
- CASE|tests/unit/runner-availability-sync.test.ts|59|残す|初期閉鎖から同意と現Sessionの照合後に受領gateを開き、Session変更で閉じる。CLI状態報告とは別のTask受領制御|src/runtime/runner-availability-sync.ts:87、src/runtime/remote-cancel-production-host.ts:1922、requirements/05-local-runner.md:60: 静的照合
- CASE|tests/unit/runner-availability-sync.test.ts|79|残す|手動停止、未設定、再起動、通信失敗で同意や再開を推測しない。誤って新規Taskを受領する故障を防ぐ|src/runtime/runner-availability-sync.ts:115、requirements/05-local-runner.md:60: 静的照合
- CASE|tests/unit/runner-availability-sync.test.ts|103|残す|未接続、credential失効、安全停止、Git不一致、generation不一致、同意なしでは利用可能を要求しない。安全条件を欠く受領を防ぐ|src/runtime/runner-availability-sync.ts:104、src/runtime/runner-availability-sync.ts:171、requirements/05-local-runner.md:60: 静的照合
- CASE|tests/unit/runner-availability-sync.test.ts|129|残す|HTTP待機中にSessionまたは登録generationが変化した場合、古いRECONCILEを送らず受領gateを開かない|src/runtime/runner-availability-sync.ts:115、tests/unit/runner-availability-sync.test.ts:59: 静的照合
- CASE|tests/unit/runner-availability-sync.test.ts|153|残す|複数Bindingの一つで許可が失効した場合、正常Bindingだけで受領gateを開かない。単一Bindingの失敗とは異なる集約条件|src/runtime/runner-availability-sync.ts:115、tests/unit/runner-availability-sync.test.ts:103: 静的照合
- CASE|tests/unit/runner-availability-sync.test.ts|170|残す|Device APIの固定requestと応答identity、状態整合性、余分な秘密フィールドを検証する。CLIのTask読取APIとは異なる公開API契約|src/runtime/runner-availability-sync.ts:38、src/runtime/runner-availability-sync.ts:77、src/cancel/remote-cancel-http.ts:1: 静的照合
- CASE|tests/unit/runner-availability-sync.test.ts|195|残す|同一Sessionで明示closeされた後、保留中の承認応答がgateを再び開かない。Session変更の競合テストでは検出できない|src/runtime/runner-availability-sync.ts:108、tests/unit/runner-availability-sync.test.ts:129: 静的照合
- CASE|tests/unit/runner-availability-sync.test.ts|217|残す|Binding削除と再登録の後に旧同意を再利用せず受領を閉じる。再登録だけでTask受領が自動再開される故障を防ぐ|src/runtime/runner-availability-sync.ts:115、requirements/05-local-runner.md:60: 静的照合
- CASE|tests/unit/runner-availability-sync.test.ts|230|残す|承認済みSessionの定期確認中はgateを維持し、安全条件が失われたら閉じる。確認中の一時的な誤停止と危険状態での誤受領を区別する|src/runtime/runner-availability-sync.ts:115、requirements/05-local-runner.md:60: 静的照合
- CASE|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts|83|残す|CodexとClaudeの両Adapterが共通会話portで応答する。片方の接続退行はTask利用者への会話結果を失わせる|src/runtime/runner-conversation-production-host.ts:226、requirements/09-interface-and-artifacts.md:152: 静的照合
- CASE|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts|100|残す|既知Providerの安全な状態と未知Providerの拒否を確認する。誤選択や不正な利用可否表示を防ぐ|src/runtime/cli-adapters/index.ts:1、requirements/09-interface-and-artifacts.md:154: 静的照合
- CASE|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts|115|残す|Codex JSONLから途中のイベントではなく最後のagent messageを返す。会話CLIに誤った結果を表示する故障を検出する|src/runtime/cli-adapters/codex-cli-adapter.ts:6、tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts:232: 静的照合
- CASE|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts|130|残す|CLI未導入と未認証のとき会話processを開始せず安全停止する。利用可能状態の報告だけでは起動抑止を検証できない|requirements/09-interface-and-artifacts.md:154、tests/unit/awop-09-21-c12/cli-availability-report.test.ts:70: 静的照合
- CASE|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts|145|残す|秘密候補、絶対Path、過大Contextを実行入力前に拒否する。外部Providerへの不要な情報送信を防ぐ|requirements/09-interface-and-artifacts.md:158、requirements/09-interface-and-artifacts.md:162: 静的照合
- CASE|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts|166|残す|実行中の会話子processを停止し終了と安全な結果を確認する。検査process停止とは対象が異なる|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts:283、requirements/05-local-runner.md:151: 静的照合
- CASE|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts|232|残す|tool進捗に秘密候補があっても最終回答を独立に判定し、安全回答は返し、秘密や絶対Pathを含む回答は停止する。JSONLの最終選択だけでは安全性を検証できない|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts:115、requirements/09-interface-and-artifacts.md:158: 静的照合
- CASE|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts|246|残す|認証検査中のstop、重複実行拒否、遅延成功の無視、再検査を確認する。古い成功でCLIを利用可能と誤表示する故障を防ぐ|src/runtime/cli-adapters/cli-availability-report.ts:166、tests/unit/awop-09-21-c12/cli-availability-report.test.ts:350: 静的照合
- CASE|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts|267|残す|version失敗、認証失敗、成功と検査出力の破棄を確認する。報告側の模擬例外では実検査結果の分類を検証できない|tests/unit/awop-09-21-c12/cli-availability-report.test.ts:329、requirements/09-interface-and-artifacts.md:154: 静的照合
- CASE|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts|283|残す|停止に応じない検査processの終了を確認する。会話process停止テストでは検査中の資源解放を検証できない|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts:166、requirements/05-local-runner.md:151: 静的照合
- CASE|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts|306|残す|公開error message mapの変更を拒否し、後続の安全なエラー文言を維持する。変更可能なら利用者表示に任意文字列が混入し得る|tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts:306、src/runtime/cli-adapters/index.ts:1: 静的照合

## Findings

- 報告（未検証）: Task一覧の表示、CLI Adapterの利用可能状態報告、RunnerのTask受領gateは異なる製品経路であり、互いのテストをそのまま代替にはできない。
- 報告（未検証）: 残すと判定したケースは、確認した近接ケースでは入力または観測対象が異なる。全リポジトリの重複不存在を証明したものではない。
- 報告（未検証）: runner-availability-sync.test.ts:230 は受領gateを検証するが、テスト名にある実行中Taskの停止有無を直接観測していない。
- 報告（未検証）: HEADが指定コミットと一致することを確認した。隔離環境を準備していないためテストや実Appは実行していない。

## Follow-up

- 未判定の3宣言について、継承getterや可変Proxyが公開経路に入る条件、およびstatusでCoordinator状態を読み込む製品要件を確認する。
