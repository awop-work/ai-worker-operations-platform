# native-error-runner-security-20261102 実行Summary

- Task: native-error-runner-security-20261102
- Worker: slot-1
- Attempt: 0f20d989-c262-4518-bef3-00abc2fa3cd8
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-01T18:57:46.818Z

## 実行結果

両エラーの factory と throw 専用 helper を native Error に置き換えた。固定メッセージ、拒否判定、評価順序、default-deny と prestart の動作を維持した。

## 変更Path

- src/security/egress-policy.ts
- src/security/egress-connection.ts
- src/security/provider-permission.ts
- tests/unit/awop-05-08-egress-policy.test.ts

## 検証

- npm run typecheck: 成功。
- ./node_modules/.bin/tsc -p tsconfig.test.json --outDir [local path omitted] 成功。テスト用出力は一時ディレクトリに生成した。
- node --test [local path omitted] [local path omitted] 23 件成功、失敗・skip なし。拒否時に requester を呼ばないこと、DNS の失敗時拒否、prestart の disabled 結果を含む。
- node --input-type=module -e '…': コンパイル済み provider-permission に対する局所 assertion が成功。null 入力の両 check が DENIED を返し、3 つの assertion が既存の安全なメッセージで throw することを確認した。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 変更前 SHA256 は egress-policy.ts が 1a64ef04870ae5639abda97e887d913aa6bf191153f765a8323591a05e38e29f、provider-permission.ts が 716a78969b9badfddeca9a22da90c68f220aeb8f9b2b68e7a09f8ee0b36fca5b で、指定値と一致。egress-connection.ts は dd55d7a3566bb921cf3ed9b668ebdecb20b4b6a80b29153df5c16c327c3bddfe。
- 報告（未検証）: 両エラーの名前、tagged identity、code の本番参照は見つからなかった。egress-connection.ts は旧 factory を生成に使用していた。DNS resolver の code 判定は ENODATA／ENOTFOUND 専用で、対象エラーの code とは別。resolver 失敗は汎用 catch で DENY に変換される。
- 報告（未検証）: task-execution-gate-preparation.ts は egress 例外を一律 egress-policy-unavailable、provider permission の準備例外を一律 execution-authorization-denied に変換する。CLI adapter 等の汎用 code 判定は別の限定された code を対象とする。provider の decision outcome と reason は維持した。
- 報告（未検証）: 変更後 SHA256: src/security/egress-policy.ts 09decb5a52a4d08bfc8031a8f376ef2d0afec4c5c553ab22fe1ff5e28611ff83; src/security/egress-connection.ts ea76cff39e557188a513ec0a2dc8b335d03411f07cfc102de0821fea15029d90; src/security/provider-permission.ts 355b1aabfe7ad30cfd2ba0660ef85deb9e1b2cdaa1ffe464999077c37df7187c; tests/unit/awop-05-08-egress-policy.test.ts 85d37134b526313cb67e5db3f44669f47673e3ecf323bd5c4c0064a0a9d11ba0。
- 報告（未検証）: 旧 factory、guard、code 定数と参照を検索して整理した。既存ファイル内の置換であり、分割や依存追加は行っていない。対象外の既存差分は保持した。
- 報告（未検証）: provider-permission を直接対象とする既存テストは検索範囲に見つからず、局所 assertion で代替した。実 provider 呼び出しや外部ネットワーク接続は行っていない。

## Follow-up

- なし
