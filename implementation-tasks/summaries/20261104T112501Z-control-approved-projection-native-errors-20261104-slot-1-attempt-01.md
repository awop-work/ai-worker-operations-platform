# control-approved-projection-native-errors-20261104 実行Summary

- Task: control-approved-projection-native-errors-20261104
- Worker: slot-1
- Attempt: 7b84c6d2-e645-4314-b126-ef8b68f747d1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T11:25:01.730Z

## 実行結果

既存差分、HEAD、要件、および指定範囲内の直接呼び出し元を調査しました。実装と受け入れ条件の検証は未完了です。ファイルは変更していません。

## 変更Path

- なし

## 検証

- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-03-07-approved-public-projection.test.ts: 失敗。直接実行では @/ エイリアスを解決できず、テスト本体は実行されませんでした。
- git diff --check -- src/control-server/persistence/approved-public-projection.ts src/control-server/request/request-api.ts tests/unit/awop-03-07-approved-public-projection.test.ts tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts tests/unit/awop-09-19-c13-requester-private-request-list.test.ts tests/integration/awop-03-08-reapproval.test.ts: 成功。対象ファイルの既存差分に空白エラーはありません。

## Findings

- 報告（未検証）: Request API には projection の直接呼び出しが2箇所あり、発行済み projection エラーの識別に基づいて入力不正と不変条件違反を区別しています。外部から投げられた同形の code は信頼できません。
- 報告（未検証）: 書き込み範囲外の tests/unit/cli-chat-intake.test.ts:353 も projection ポートに正常結果の配列を注入しています。結果契約の設計時に、この利用箇所との整合が必要です。
- 報告（未検証）: 指定ファイルには作業開始前から差分がありました。保持しています。
- 報告（未検証）: 型検査、DB、ソケット、ブラウザーの検証は実行していません。

## Follow-up

- 結果契約を実装し、直接呼び出し元と focused tests を更新したうえで、プロジェクトのコンパイル済みテスト手順による検証が必要です。正常結果もラップする契約を選ぶ場合は、tests/unit/cli-chat-intake.test.ts を書き込み範囲に追加する必要があります。
- 実DBと rollback の検証は指定どおり最終 grouped validation で実施してください。
