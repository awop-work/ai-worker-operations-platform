# finalizer-native-error-review-20261103 実行Summary

- Task: finalizer-native-error-review-20261103
- Worker: slot-2
- Attempt: f8033a69-eb5d-4e09-82bd-61de28344f89
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-03T03:33:43.586Z

## 実行結果

読み取り専用で調査した。Finalizer transport のエラー識別を配送・再試行の判断に使う本番 consumer は確認されず、入力と依存先からの例外を固定文言の native Error に変換することで、配送順序と再試行動作を維持できる。ただし、発行済みエラーの同一オブジェクトを再 throw する既存の内部挙動とテストは変わる。

## 変更Path

- なし

## 検証

- Runner の src、tests、package.json でエラー定義・参照・配送経路を検索し、指定された Journal、Protocol、Control Plane、要件と Ticket を静的に確認: 完了。契約に従いテスト、実装、外部接続は実行していない。
- git rev-parse HEAD および対象 Runner ファイルの git status --short: Runner HEAD 7ca261cbe1279c317f675046edb637a188f043cc、Control Plane HEAD 033f0e0089d495ad2168a0c0b6e4bc529a412bf8、Protocol HEAD b552ec4bff78573ee9376e7b67ea06720378d3e0、仕様 HEAD 2584ffb7330d2a5588c901ccf4c5444a4fff5111。Runner の package.json、src/finalizer/git-finalizer.ts、src/transport/finalizer-transport.ts、tests/transport/finalizer-transport.test.ts は変更済みであり、調査対象は HEAD 単体ではなく現在の作業ツリー。

## Findings

- 報告（未検証）: 観測: src/transport/finalizer-transport.ts:22-54 の code、name、WeakSet と factory/guard の参照は、同ファイルの throw と catch、および tests/transport/finalizer-transport.test.ts に限られる。外部から名前や code を分岐に使う Runner の本番参照は検索で見つからなかった。package.json は private な @awop/runner 0.1.31 で exports フィールドを持たず、Protocol の公開 Finalizer wire contract は runner-api/runner-finalizer-contract.ts:26、573-574 の version 2 で、transport エラーを含まない。ただしモジュール自体の named export は存在するため、調査範囲外の直接 import まで存在しないとは断定できない。
- 報告（未検証）: 観測: オブジェクト identity は同ファイル:125-127、205-207 の guard による再 throw を制御する。tests/transport/finalizer-transport.test.ts:246-269 は payload getter または fake execute が以前 factory から取得したエラーを投げる人工的なケースを検証している。実際の src/finalizer/git-finalizer.ts:1155-1244 の execute がその factory を使う参照はない。エラー message の一致で制御する本番参照も見つからない。
- 報告（未検証）: 観測: commandFromMessage は kind、TASK_EXECUTE、payload parser と digest、operation/project/task/execution、scope の project/repository/record、session、restore generation を検証してから execute する（src/transport/finalizer-transport.ts:95-184）。ingress は現行 session と generation、Runner、digest、scope なども検証する（src/execution/runner-finalizer-ingress.ts:143-181）。既存の順序、getter の読み取り回数と例外境界を変更しないことが移行条件。
- 報告（未検証）: 観測: send の成功後にだけ markResultSent を呼ぶ（src/transport/finalizer-transport.ts:211-229）。本番 loop は ACCEPTED または DUPLICATE だけを送信成功とし、例外を分類せず待機して再試行する（src/runtime/finalizer-production-loop.ts:90-158）。ingress は送信前に pendingResults を保存し、失敗時は残し、再送後の mark 成功時に削除する（src/execution/runner-finalizer-ingress.ts:182-205）。再起動後は durable pending の replay が別経路で行われる（同:208-238、src/runtime/main.ts:779-804）。
- 報告（未検証）: 観測: Journal 結果は NOT_NOTIFIED で記録され、terminal の未通知 command が pendingCommands に選ばれる。再受領時は保存結果を再利用し、不明状態では mutation を許さず照合する（src/finalizer/git-finalizer.ts:1124-1139、1206-1269）。mark は Journal を再読込し、遷移済みなら変更せず、それ以外は一時ファイルの rename で保存する（src/journal/operation-journal.ts:364-383、561-586）。
- 報告（未検証）: 観測: Control Plane は command digest、scope、Runner、session、generation を確認し、既存結果と resultId および digest が一致した場合だけ DUPLICATE を返す。競合更新後も同じ照合を行う（src/control-server/persistence/runner-finalizer-command-queue.ts:700-813）。仕様 requirements/05-local-runner.md:143 は古い更新の拒否と重複処理の防止を要求し、AWOP-09-19-C11-D1-R1-finalizer-production-session.md:30-33、42-44 は受理後の mark と同一結果の再送を要求する。
- 報告（未検証）: 提案: factory、code 配列・型、guard、WeakSet を削除し、各失敗箇所で固定の安全な文言の new Error を直接 throw する。parser/digest および execute の catch は捕捉値のプロパティを読まず固定 Error に変換する。digest 不一致判定を catch の外に置くか、同一の固定 Error を catch 内で生成する。sender と mark の catch は分離したまま固定 Error を出し、元の例外や cause を公開しない。scopeAdmissionError の追加 getter 読み取り、sendResult の二度目の sender getter と receiver、dispatchAndSend の既定引数評価位置は、既存挙動を維持するなら保持する。
- 報告（未検証）: テスト提案: tests/transport/finalizer-transport.test.ts の factory、guard、code、発行済み identity の assertion は native Error と固定の安全な出力、無実行・無 mark の assertion に置き換える。scope/digest/session の優先順位、hostile 値を検査しないこと、sender getter と receiver、send 後 mark、send/mark 失敗時のイベント順は維持する。tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:216-335 と tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:105、207 の再接続・拒否・再送を保持する。mark が状態変更前に失敗する場合と変更後に応答を失う場合を区別する追加ケースが有用。
- 報告（未検証）: 未解決の安全上の制約: mark の書込みが反映される前に失敗すれば NOT_NOTIFIED から再送され、反映後に例外となれば次の pendingCommands では選ばれない。後者でも sender は mark より先に成功しているが、汎用 ingress の sendMessage 成功だけでは Control Plane の ACCEPTED/DUPLICATE を確認できない経路がある（src/execution/runner-finalizer-ingress.ts:91-140）。本番 HTTP loop は明示的な受理を確認する。この既存の配送保証の差と、Journal write 例外後の実状態不明を、エラー置換で解消したと見なしてはならない。

## Follow-up

- なし
