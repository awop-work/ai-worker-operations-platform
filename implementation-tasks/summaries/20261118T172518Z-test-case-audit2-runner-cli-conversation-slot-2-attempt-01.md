# test-case-audit2-runner-cli-conversation 実行Summary

- Task: test-case-audit2-runner-cli-conversation
- Worker: slot-2
- Attempt: 8d8c873f-eecc-4aa3-a330-59c8e890de86
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-18T17:25:18.101Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f を読み取り専用で調査し、指定された42宣言すべてを一度ずつ報告した。37宣言は残すと判断し、5宣言は製品経路での発生可能性または代替の照合が不足するため未判定とした。テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 対象コミット 8b19f239580201c5b686fb65d7850c9439cbde6f と一致。
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|76|残す|CLIから同じ入力を再実行した際、Supervisorの二重実行や入口の取り違えが起きる|src/runtime/runner-conversation.ts:1383、requirements/03-request-contract.md:72,82: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|108|残す|Web配信の再受信で同じ操作を二重実行したりWebの結果を取り違えたりする|src/runtime/runner-conversation.ts:1302、requirements/03-request-contract.md:72,82: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|142|残す|通常のCLI起点CommandがWeb受信経路から実行されると入口境界を迂回する|src/runtime/runner-conversation.ts:799,1331: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|172|残す|結果送信が認証拒否された場合に成功と扱うと、未受理の会話結果を確定する|src/runtime/runner-conversation.ts:1413、requirements/03-request-contract.md:80: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|211|残す|別Runner、Session、世代、操作または結果の受領確認を受理すると誤った結果を確定する|src/runtime/runner-conversation.ts:1288、requirements/03-request-contract.md:80: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|237|未判定|不正な結果配送入力の送信防止を検査しているが、製品経路が不正入力をsendResultへ渡し得るか、同じ境界を検証する代替があるかの照合が不足|src/runtime/runner-conversation.ts:1253,1302,1383: 判定保留
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|250|残す|不正形式または別操作の拒否応答を正当な拒否として扱うと結果の状態を誤認する。211行は成功応答の不一致を対象とする|src/runtime/runner-conversation.ts:1288、tests/unit/awop-09-21-c3-runner-conversation.test.ts:211: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|268|残す|同じ冪等キーで内容が変わった再送を実行すると別のAI処理を発生させる|src/runtime/runner-conversation.ts:932、requirements/03-request-contract.md:82: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|295|残す|Journal内の保存済み結果に秘密候補が含まれると再生時に外部へ漏れる|src/runtime/runner-conversation.ts:959、tests/unit/awop-09-21-c3-runner-conversation.test.ts:636: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|346|残す|処理予約後に結果が不明な状態で再実行するとAI処理が重複する|src/runtime/runner-conversation.ts:952、requirements/03-request-contract.md:82: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|373|残す|Journalの読取・予約・書込の失敗後に再試行すると、特に書込失敗後にAI処理を二重実行し得る|src/runtime/runner-conversation.ts:908,1002,1189、requirements/03-request-contract.md:82: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|398|残す|再接続前のSession宛て配送を実行・送信すると古い操作を処理する|src/runtime/runner-conversation.ts:1217,1263,1312、requirements/03-request-contract.md:80: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|431|残す|CLIのSupervisor実行中にSessionが置き換わった場合、古い結果を成功として返し得る|src/runtime/runner-conversation.ts:1133,1168、requirements/03-request-contract.md:80: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|461|残す|Web応答の実行中に再接続した場合、保存済み結果を再配送できないかAIを二重実行する|src/runtime/runner-conversation.ts:1133,1189,1346、requirements/03-request-contract.md:80,82: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|490|残す|Journal読取中にSessionが変わっても実行を続けると古いSessionでAIを起動する|src/runtime/runner-conversation.ts:888,914、requirements/03-request-contract.md:80: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|526|残す|結果送信中にSessionが変わると受領状態を確定できないのに成功と返し得る|src/runtime/runner-conversation.ts:1276,1413、requirements/03-request-contract.md:80: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|561|未判定|完了済みJournalの結果変更を拒否する検査だが、この宣言はメモリ実装を使い、製品HostはファイルJournalを使う。製品経路で同じCommandへの異なる結果書込が発生し得るかとファイル実装の代替検査の照合が不足|src/runtime/runner-conversation.ts:336,472、src/runtime/runner-conversation-production-host.ts:156: 判定保留
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|594|残す|Scannerが危険・不明・失敗を返した際に通過させると秘密候補がSupervisorへ渡る一方、正常な判定は通過する必要がある|src/runtime/runner-conversation.ts:708,878: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|636|残す|Offlineや入力中の秘密候補・ローカル絶対Pathを処理すると不要なAI実行や情報漏えいが起きる。594行は注入Scannerの判定を対象とする|src/runtime/runner-conversation.ts:678,698,708、tests/unit/awop-09-21-c3-runner-conversation.test.ts:594: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|711|残す|計画見直しCommandのRoleや操作を通常会話として処理すると見直し結果を返せない|src/runtime/runner-conversation.ts:1383、requirements/03-request-contract.md:96: 判定済み
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|753|未判定|例外のgetterを評価すると例外処理が失敗し詳細が漏れる可能性を検査するが、製品のtransportからこの形の例外が到達する根拠と代替検査の照合が不足|src/runtime/runner-conversation.ts:1253,1413、src/transport/conversation-transport-http.ts:596: 判定保留
- CASE|tests/unit/awop-09-21-c3-runner-conversation.test.ts|768|未判定|transport例外がSession失効を偽装する場合の分類を検査するが、製品transportで同じ形の例外が発生し得るかとユーザーに生じる区別の必要性の照合が不足|src/runtime/runner-conversation.ts:1253,1413、src/transport/conversation-transport-http.ts:596: 判定保留
- CASE|tests/unit/runner-cli-chat.test.ts|27|残す|既存Requestへの送信後に結果取得を繰り返す際、送信自体を繰り返すと会話処理が重複する|src/runtime/runner-cli-chat.ts:184,193、requirements/03-request-contract.md:82: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|33|残す|質問ID付き回答の送信やCLI引数の拒否が壊れると回答を質問に結び付けられない、または意図しない入力を受け付ける|src/runtime/runner-cli-chat.ts:93,165、requirements/03-request-contract.md:78: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|43|残す|送信・結果照会・Context取得のSession紐付けが失われると別Sessionの操作を送る|src/transport/conversation-transport-http.ts:627,643、requirements/03-request-contract.md:80: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|65|残す|質問ID省略時に現在の未回答質問を選ばないと回答が通常メッセージとして扱われる|src/runtime/runner-cli-chat.ts:177、requirements/03-request-contract.md:78: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|71|残す|Contextを取得できない、形式が不正、または別Projectの場合に送信すると誤った会話に書き込む|src/runtime/runner-cli-chat.ts:73,169、requirements/03-request-contract.md:78: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|80|残す|新規Request開始後に初回メッセージを再送すると会話やAI実行が重複する|src/runtime/runner-cli-chat.ts:145,184、requirements/03-request-contract.md:70,82: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|93|残す|既存Requestなしの質問指定や古いRequest Versionで回答すると対象の質問や状態を正しく照合できない|src/runtime/runner-cli-chat.ts:109,177、requirements/03-request-contract.md:78: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|99|残す|新規会話開始のHTTP要求が現在のRunner Sessionに結び付かなければ別Sessionでの操作となる|src/transport/conversation-transport-http.ts:613、requirements/02-project-access.md:89: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|114|未判定|変化するgetterから検証値と送信値が食い違うことを検査しているが、製品呼出しは通常の文字列オブジェクトを生成するため、この入力が製品経路で発生する根拠が不足|src/runtime/runner-cli-chat.ts:150、src/transport/conversation-transport-http.ts:171,613: 判定保留
- CASE|tests/unit/runner-cli-chat.test.ts|128|残す|HTTP認証・競合・一時障害で失敗を区別せず再試行すると処理状態を誤認し、新規会話を重複作成し得る|src/transport/conversation-transport-http.ts:287,421,613、requirements/03-request-contract.md:80,82: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|150|残す|Credential取得失敗後に要求を送信したり詳細を返したりすると認証境界と秘密保護を損なう|src/transport/conversation-transport-http.ts:364,433: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|162|残す|最初の未回答質問の後ろに不正な質問がある場合も応答全体を拒否しないと、不完全なContextで回答対象を決定する|src/transport/conversation-transport-http.ts:200,206、requirements/03-request-contract.md:78: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|173|残す|新規会話が待機中または結果不明のとき、Request IDを失うか開始を再実行すると復旧できない、または重複する|src/runtime/runner-cli-chat.ts:145,157,189、requirements/03-request-contract.md:80,82: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|186|残す|開始応答内のCommandが別の所有者を示す場合に結果照会へ進むと別人の操作結果を扱う|src/runtime/runner-cli-chat.ts:35,67、requirements/02-project-access.md:89: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|195|残す|起動が通常要求より遅い場合に早期Timeoutすると会話開始結果が不明になり、逆に通常照会のTimeoutまで延びると応答が遅延する|src/transport/conversation-transport-http.ts:45,421,613: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|221|残す|開始結果が不明な場合に障害段階・制限されたコード・同じキーの案内を失うと利用者が状態を誤認し再操作時に重複し得る|src/runtime/runner-cli-chat.ts:12,138,149、requirements/03-request-contract.md:80,82: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|233|残す|transportの予期しない障害コードをそのまま診断に出すと内部詳細がCLIへ漏れる|src/runtime/runner-cli-chat.ts:12,138: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|242|未判定|変化するgetterから検証後に別の診断値が出ることを検査しているが、製品HTTP transportがこのような戻り値を返す経路と代替検査の照合が不足|src/runtime/runner-cli-chat.ts:12,150、src/transport/conversation-transport-http.ts:613: 判定保留
- CASE|tests/unit/runner-cli-chat.test.ts|253|残す|新規会話開始が応答しない場合に上限で中断しなければCLIが待ち続ける。195行は上限未満の遅い成功と通常要求のTimeoutを検査する|src/transport/conversation-transport-http.ts:45,446,613、tests/unit/runner-cli-chat.test.ts:195: 判定済み
- CASE|tests/unit/runner-cli-chat.test.ts|276|残す|Context取得が遅い場合にその時間をCLIの待機予算から除くと結果照会が予算を超えて続く|src/runtime/runner-cli-chat.ts:135,172,193: 判定済み

## Findings

- 報告（未検証）: 42宣言の内訳は、残す37、未判定5。373行は1宣言で3つのJournal障害ケースを生成する。
- 報告（未検証）: 残すという判断は、当該宣言を直ちに削除する根拠が確認できなかったことを示す。全リポジトリに代替が存在しないことまでは主張しない。
- 報告（未検証）: 要件参照の requirements/ は契約で指定された spec リポジトリの requirements/ を指す。実装・テスト参照は runner リポジトリを指す。
- 報告（未検証）: 実装・テスト・設定は変更せず、隔離環境の準備やテスト実行は行っていない。

## Follow-up

- 未判定の5宣言について、実際の製品呼出しで注入値・例外・不正配送が到達する条件と、同一の故障を検出する近傍テストを照合する。
- 561行について、ファイルJournalを使う製品経路で結果上書きが発生し得る条件と、ファイルJournalに対する既存の代替テストを照合する。
