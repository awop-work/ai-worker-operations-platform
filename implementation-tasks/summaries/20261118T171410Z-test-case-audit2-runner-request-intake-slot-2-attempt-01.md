# test-case-audit2-runner-request-intake 実行Summary

- Task: test-case-audit2-runner-request-intake
- Worker: slot-2
- Attempt: 7ebfed43-7c96-437d-a9ac-0da669fea68e
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-18T17:14:10.712Z

## 実行結果

固定リビジョン 8b19f239580201c5b686fb65d7850c9439cbde6f の指定34宣言を照合し、すべて残すと判定した。テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/request-intake-conversation.test.ts|63|残す|日本語がRepository名に隣接する通常返信とパス逸脱を両providerで区別できないと、正当な返信の拒否または危険な参照の送信が起きる|tests/unit/request-intake-conversation.test.ts:63、src/runtime/request-intake-conversation.ts:36: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|155|残す|3種類の判断を両providerで送信後に再起動して再受領する際、判断の欠落やAIの二重実行が起き得る|tests/unit/request-intake-conversation.test.ts:153、src/runtime/runner-conversation.ts:667、requirements/03-request-contract.md:82: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|172|残す|CLI経由の回答で履歴や質問IDが失われると、回答と確認事項を結び付けられない|tests/unit/request-intake-conversation.test.ts:172、src/runtime/runner-conversation.ts:801、requirements/03-request-contract.md:70、requirements/03-request-contract.md:78: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|192|残す|Evidence付きContextで正当なIDまたは空参照が受理されず、契約案作成が止まるか参照情報が欠落する|tests/unit/request-intake-conversation.test.ts:192、src/runtime/request-intake-conversation.ts:23、requirements/03-request-contract.md:86: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|218|残す|提供されていないEvidence IDをproviderが生成した場合、存在しない根拠を契約案として送る危険がある|tests/unit/request-intake-conversation.test.ts:218、src/runtime/request-intake-conversation.ts:83、requirements/03-request-contract.md:86: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|238|残す|複数RepositoryのMap、参照専用対象、影響解析、権限取消しを扱う際、誤対象の契約や不正な参照が送られ得る|tests/unit/request-intake-conversation.test.ts:238、src/runtime/runner-conversation-production-host.ts:289、src/runtime/request-intake-conversation.ts:100、requirements/03-request-contract.md:88: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|318|残す|大きな完全Snapshotの末尾Nodeと追加情報を取得できないと、利用可能な根拠を落として契約案を作れない|tests/unit/request-intake-conversation.test.ts:318、src/runtime/request-intake-conversation.ts:22、requirements/03-request-contract.md:88: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|344|残す|Claudeの構造化成功応答とエラー応答の判別が壊れると、有効な質問を拒否するか失敗を成功扱いする|tests/unit/request-intake-conversation.test.ts:344、src/runtime/request-intake-conversation.ts:56: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|364|残す|不正な形式、異なるidentity、秘密や許可外Repositoryを含む出力をinstalled経路が受理すると、不正な判断や情報が送信され得る|tests/unit/request-intake-conversation.test.ts:352、src/runtime/request-intake-conversation.ts:67、src/runtime/cli-adapters/local-cli-adapter.ts:780: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|373|残す|相対パスに見えるsymlinkがRepository外へ解決される場合、パスの包含検証が欠けると外部参照を送信し得る|tests/unit/request-intake-conversation.test.ts:373、src/runtime/runner-conversation-production-host.ts:317、src/runtime/request-intake-conversation.ts:36: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|383|残す|許可Repositoryが空のとき、通常会話を許しつつdraftやファイル参照を拒否しないと、会話不能または未許可参照が発生する|tests/unit/request-intake-conversation.test.ts:383、src/runtime/runner-conversation-production-host.ts:286、requirements/03-request-contract.md:86: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|396|残す|完全な結果のoperationId、requestVersion、回答questionIdの不一致を捨てると別操作や別質問の結果を受理し得る|tests/unit/request-intake-conversation.test.ts:396、src/runtime/request-intake-conversation.ts:83、requirements/03-request-contract.md:78: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|406|残す|CLIのHTTP claimとdeliveryの接続や再送が壊れると、結果が届かないか同一要求でAIが再実行される|tests/unit/request-intake-conversation.test.ts:406、src/runtime/runner-conversation.ts:801、requirements/03-request-contract.md:70、requirements/03-request-contract.md:82: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|435|残す|所有者不一致、登録失効、古いsession、ContextなしCLI claimでproviderが起動すると、権限外または古い要求が処理される|tests/unit/request-intake-conversation.test.ts:434、src/runtime/runner-conversation-production-host.ts:267、src/runtime/runner-conversation.ts:1393: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|449|残す|同意取消し後の通常会話が旧rootを読んだり拒否されたりすると、権限外アクセスまたは利用不能が生じる|tests/unit/request-intake-conversation.test.ts:449、src/runtime/runner-conversation-production-host.ts:286、src/runtime/runner-conversation-production-host.ts:312: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|458|残す|単一の同意済みRepositoryで実行rootが選ばれないと、許可された作業対象をCLIが利用できない|tests/unit/request-intake-conversation.test.ts:458、src/runtime/runner-conversation-production-host.ts:312: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|467|残す|同意取消し後にneutral環境で生成されたRepository参照やdraftを受理すると、現在の許可を持たない対象が結果に含まれる|tests/unit/request-intake-conversation.test.ts:467、src/runtime/runner-conversation-production-host.ts:330: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|479|残す|同一hostで別claimの間に同意を取り消したとき旧rootを再利用すると、取り消されたRepositoryを再び読める|tests/unit/request-intake-conversation.test.ts:479、src/runtime/runner-conversation-production-host.ts:274、src/runtime/runner-conversation-production-host.ts:312: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|490|残す|ContextのRequest identity不一致や直接CLI起動による認証済みclaimの迂回を許すと、別Requestの文脈で処理が実行される|tests/unit/request-intake-conversation.test.ts:490、src/runtime/runner-conversation.ts:1393: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|501|残す|Context準備中に停止またはsession世代変更が起きた後、古い処理が成功を返すと無効な結果が反映され得る|tests/unit/request-intake-conversation.test.ts:501、src/runtime/runner-conversation-production-host.ts:248、src/runtime/runner-conversation-production-host.ts:330: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|518|残す|intake Contextを持たない既存会話で結果や重複処理が壊れると、従来利用者が応答を得られないか再実行される|tests/unit/request-intake-conversation.test.ts:518、src/runtime/request-intake-conversation.ts:125、src/runtime/runner-conversation.ts:667: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|525|残す|同じidempotency keyで会話sequenceが変わった要求を再実行または旧結果へ同一視すると、異なる会話に誤結果が返る|tests/unit/request-intake-conversation.test.ts:525、src/runtime/runner-conversation.ts:285、requirements/03-request-contract.md:82: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|534|残す|subprocess出力が上限を超えた際に停止しなければ資源を圧迫し、過大な結果を送信し得る|tests/unit/request-intake-conversation.test.ts:534、src/runtime/cli-adapters/local-cli-adapter.ts:400: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|541|残す|既定Claude起動時に書込みツールや設定済みMCPが有効になると、仕様整理の読み取り専用境界を越え得る|tests/unit/request-intake-conversation.test.ts:541、src/runtime/cli-adapters/local-cli-adapter.ts:734、requirements/03-request-contract.md:88: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|559|残す|承認後plan出力を現行境界で未対応なのに受理すると、不完全な契約のproposalが成功として扱われ得る|tests/unit/request-intake-conversation.test.ts:559、src/runtime/cli-adapters/local-cli-adapter.ts:318、src/runtime/cli-adapters/approved-plan-context.ts:64: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|580|残す|provider準備中にRunner登録が失効した後も成功を送ると、失効済み主体の処理が反映され得る|tests/unit/request-intake-conversation.test.ts:580、src/runtime/runner-conversation-production-host.ts:303、src/runtime/runner-conversation-production-host.ts:330: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|592|残す|稼働中のintake subprocessを停止できないと、停止後も処理や資源消費が続き、成功結果が漏れる可能性がある|tests/unit/request-intake-conversation.test.ts:592、src/runtime/runner-conversation-production-host.ts:265、src/runtime/cli-adapters/local-cli-adapter.ts:354: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|602|残す|同一claimが同時到着したとき予約が競合すると、providerが二重起動して異なる結果を返し得る|tests/unit/request-intake-conversation.test.ts:602、src/runtime/runner-conversation.ts:989、requirements/03-request-contract.md:82: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|612|残す|結果delivery失敗後の再起動で保存済み判断が失われると、結果を回復できないかproviderを二重実行する|tests/unit/request-intake-conversation.test.ts:612、src/runtime/runner-conversation.ts:1101、requirements/03-request-contract.md:80: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|624|残す|承認済みproposalを返すsupervisorの同一要求再受領で構造化結果が変化または再生成されると、後続処理のidentityと内容がずれる|tests/unit/request-intake-conversation.test.ts:624、src/runtime/runner-conversation.ts:667: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|671|残す|不正な出力の検証失敗から拒否値や秘密を送信したり、失敗分類を失ったりすると情報漏えいまたは修正不能なエラー表示につながる|tests/unit/request-intake-conversation.test.ts:655、src/runtime/cli-adapters/local-cli-adapter.ts:780、src/runtime/cli-adapters/local-cli-adapter.ts:820: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|686|残す|通常会話の回答解決、動的なリテラルパス、変更不要Repositoryを含む契約が拒否または変形されると、正当な仕様作成が止まる|tests/unit/request-intake-conversation.test.ts:686、src/runtime/request-intake-conversation.ts:28、src/runtime/request-intake-conversation.ts:39、requirements/03-request-contract.md:78: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|722|残す|provider向け指示からscope、Map参照、回答metadataの条件が失われると、妥当なdraftを生成しにくくなり不要な質問や不正な参照が増え得る。文字列検査はAIの判断品質自体を証明しない|tests/unit/request-intake-conversation.test.ts:722、src/runtime/request-intake-conversation.ts:28、src/runtime/request-intake-conversation.ts:39、requirements/03-request-contract.md:78: 静的照合
- CASE|tests/unit/request-intake-conversation.test.ts|736|残す|信頼できないparser例外のgetterや偽のcauseを処理すると、例外実行、誤った検証失敗分類、または内部情報漏えいが起き得る|tests/unit/request-intake-conversation.test.ts:736、src/runtime/cli-adapters/local-cli-adapter.ts:614、src/runtime/cli-adapters/local-cli-adapter.ts:820: 静的照合

## Findings

- 報告（未検証）: 指定34行をそれぞれ1回ずつ判定した。各テストの必要性を示したものであり、リポジトリ全体に重複が存在しないことを証明したものではない。
- 報告（未検証）: provider fixtureの成功は固定された出力に対する接続・検証の証拠であり、実際のAIの判断品質の証拠ではない。
- 報告（未検証）: 読み取り専用の条件に従い、テスト実行、ファイル変更、外部接続は行っていない。

## Follow-up

- なし
