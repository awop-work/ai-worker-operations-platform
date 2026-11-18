# runner-cli-native-errors-review-20261104 実行Summary

- Task: runner-cli-native-errors-review-20261104
- Worker: slot-1
- Attempt: d9f15736-0170-49be-bae2-91983809bc76
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T17:55:09.440Z

## 実行結果

CLI、onboarding、直接のテスト、正式Ticketを静的レビューした。実運用の登録クライアント本体は指定されたread scope外にあるため、Pairing拒否の実経路と副作用は確認できなかった。

## 変更Path

- なし

## 検証

- shasum -a 256 src/runtime/cli.ts src/runtime/main.ts src/runtime/runner-onboarding.ts tests/unit/awop-05-02-cli.test.ts tests/unit/awop-05-10-r7-app-onboarding.test.ts: 現在のSHA-256: cli.ts 90d4f214342b781d1fcdd68e54149f5ad48123cc833b993cf13a71268b56c674、main.ts 05a3691ddd5ddc55735860baa2321402edf405a153de1c85544117c5737cc295、runner-onboarding.ts 7a8fb8e9f51e8cef54ac995bb6bbf1394b1d717c4b0a7081ed5ea931db74a169、CLI test 6d80c712542aa6344fe8e0fbbbb0084dbf78efeaf5506093fdc921d284135e69、onboarding test 91b8e9205e3f60a274065c9d840243b15aec2095d786effc570256123d6b0c96。CLIとmainはいずれも提示された直前ハッシュと異なる。
- git diff、呼び出し元および対象テストの静的確認: 実施。HEADとの差分には既存の無関係な変更が含まれるため、直前スナップショットからの変更とは断定できない。契約に従いテストは実行していない。

## Findings

- 報告（未検証）: 確認事項: src/runtime/cli.ts:825 では引数の解析失敗は終了コード2、登録拒否・不正なbinding・操作失敗は1、成功は0。登録操作は1回呼ばれ、例外本文は汎用メッセージに置き換えられる。taskの引数は重複・未知フラグ、不正な識別子や選択値を操作前に拒否する。
- 報告（未検証）: 確認事項: src/runtime/main.ts:1370 のApp登録は入力検証、登録、binding検証、サービス開始、成功出力の順。失敗時は固定のコードまたはメッセージを出す。tests/unit/awop-05-02-cli.test.ts:164 と tests/unit/awop-05-10-r7-app-onboarding.test.ts:264 のPairing拒否テストは、明示的な拒否値を返す注入ダブルを使用している。
- 報告（未検証）: 確認事項: src/runtime/main.ts:1065 と :1329 は実運用で src/cancel/remote-cancel-http.js の createRemoteCancelHttpClient を使用し、src/runtime/cli.ts:152 は結果をそのまま転送する。src/registration は存在しない。クライアント本体は宣言されたread scope外のため、実際の拒否が新しい戻り値形式になるか、永続化・Credential操作の順序を満たすかは未確認。
- 報告（未検証）: 指摘: src/runtime/cli.ts:107 の isPairingRejected は、ほかのプロパティ検査と異なり、ok のプロパティ記述子取得を保護していない。対象キーを返した後にその取得で例外を投げるProxyを登録結果として受け取ると、src/runtime/runner-onboarding.ts:105 の公開ヘルパーから例外本文がそのまま伝播する。CLIとApp shellは外側で捕捉するため、この指摘を実運用の出力漏えいとは確認していない。記述子取得を安全に失敗させ、異常な戻り値を使う回帰テストを追加することを提案する。

## Follow-up

- 実運用のPairing拒否と登録時の副作用を検証するには、src/cancel/remote-cancel-http.ts と、その登録処理が直接依存する必要最小限のローカルファイルをread scopeに追加する必要がある。
- 直前スナップショットとの差を確定するには、提示された直前SHA-256に対応するCLIとmainの内容が必要。
