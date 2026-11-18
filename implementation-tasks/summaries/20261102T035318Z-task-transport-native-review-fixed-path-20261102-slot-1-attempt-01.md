# task-transport-native-review-fixed-path-20261102 実行Summary

- Task: task-transport-native-review-fixed-path-20261102
- Worker: slot-1
- Attempt: d1035e6c-505b-4a79-89a3-a7d85d65fac9
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-02T03:53:18.303Z

## 実行結果

未適用パッチの範囲では、HTTP分類や認証に新たな回帰は確認できませんでした。一方、既存のパーサーには不正入力と内部障害の分類に関する限界が2点あります。

## 変更Path

- なし

## 検証

- 読み取り専用のパッチ・ソース・テスト確認: 実施。テストは再実行していません。提示された Protocol 217、Runner 38、Control Plane 23 の成功結果は独立に検証していません。
- 実DB integration: 実行禁止のため未実施。コンパイル済み・実行未了という提示情報を確認結果には含めていません。

## Findings

- 報告（未検証）: 既存の分類上の限界: runner-api/task-transport.ts:639-647 は CLI availability payload の検証エラーをそのまま伝播し、runner-api/cli-availability-contract.ts:190-198 は通常の Error を送出します。したがって、それ以外が有効な不正 availability message は発行済み transport error と判定されず、awop-control-plane/src/app/api/runner/v1/messages/route.ts:68-91 で安全な 503 になります。これはパッチ以前からの挙動です。全ての不正 message を 400 にする要件がある場合は、内部障害を誤分類しない方法で検証失敗を識別し、route test を追加する必要があります。
- 報告（未検証）: 既存の分類上の限界: runner-api/task-transport.ts:500-548 と :655-665 は検証処理中の例外を広く捕捉し、発行済みの不正入力エラーに変換します。例えば claim の Object.freeze が通常の内部 Error を送出した場合も route は 400 を返します。この挙動はパッチで変更されません。内部障害を常に 503 とすることが必要なら、既知の検証失敗だけを変換する設計と障害注入テストが必要です。
- 報告（未検証）: パッチは failure() が発行した Error の WeakSet による識別を維持します。通常の同文 Error は識別されず、claim parser は既に発行された Error を同一参照で再送出します。public factory と型および code/name の削除は明示的に許可されています。
- 報告（未検証）: 両 route は入力解析後、runnerId・sessionId・restoreGeneration を使って認証し、認証失敗を 401、既知の入力拒否を 400、未知の障害を 503 に分類します。パッチはこの経路を変更しません。参照: awop-control-plane/src/app/api/runner/v1/messages/route.ts:48-91、awop-control-plane/src/app/api/runner/v1/commands/claim/route.ts:47-77。
- 報告（未検証）: 宣言された Runner、Control Plane、Web のソースとテストを検索した範囲では、削除対象の factory・型・code を利用する consumer は確認できませんでした。登録済み consumer 全体や外部 consumer の互換性は、この読取範囲だけでは確定できません。

## Follow-up

- 実DBを使う integration は許可された検証環境で実行し、認証・永続化・競合の実動作を確認してください。
- 既存の分類上の限界を今回の受入対象に含めるか確認してください。
