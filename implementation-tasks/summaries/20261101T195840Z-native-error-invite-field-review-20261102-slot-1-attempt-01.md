# native-error-invite-field-review-20261102 実行Summary

- Task: native-error-invite-field-review-20261102
- Worker: slot-1
- Attempt: 4a8ad063-d8bc-446f-ad99-b39e42bb4d9a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T19:58:40.197Z

## 実行結果

現行実装では契約エラーの inline metadata は除去可能ですが、単純に削除すると Repository の invalid-input field が失われます。指定された prior snapshot を確認できなかったため、スナップショットからの回帰判定は未完了です。

## 変更Path

- なし

## 検証

- 指定範囲の静的読解と Git 基点との差分確認: 実施。指定された prior snapshot の場所を特定できず、指定 SHA256 との照合は未実施。Git 基点を prior snapshot と同一とは扱っていません。
- テスト実行: 契約の read-only 制約に従い未実施。

## Findings

- 報告（未検証）: 観察: src/control-server/persistence/invite-repository.ts:246 の parseContract は、既存 Repository error を再送出し、それ以外の例外から field を取得して invalid-input に変換します。呼び出し元は同ファイルの 298〜310、330、352、372〜379、398 行にあり、issuedByUserId、recipientEmail、roleKey、tokenHash、inviteId、expectedVersion を処理します。
- 報告（未検証）: 具体的な回帰条件: src/control-server/invite/invite-contract.ts の Object.assign を変更せずに削除すると、無効な roleKey、tokenHash、expectedVersion などの Repository error から field が消えます。tests/unit/invite-repository.test.ts:489 ではこれらの field と DB 書き込みがないことを確認しています。これは提案された単純削除の欠陥であり、現行コードで既に発生している回帰ではありません。
- 報告（未検証）: 観察: parseContract は契約上の入力不正と予期しない例外を区別せず、Repository error 以外を invalid-input に変換します。また任意の例外の field を型上の許可値に検証せずメッセージに埋め込みます。現行の通常の validator は固定 field を送出しますが、この catch の一般的な分類・安全性は保証されていません。既存挙動か今回の回帰かは指定 snapshot 未確認のため判定できません。
- 報告（未検証）: 観察: その他の主要な契約 consumer は field metadata を読まず、文脈に応じて再分類します。invite-lifecycle-input.ts:288、invite-acceptance-input.ts:252 は入力 field を指定し、invite-repository.ts:268 と 494 付近、invite-acceptance.ts:541 は永続データ不正を invariant として扱います。confirmation-code/confirmation-code-verification-port.ts:285 と projects/[projectId]/invites/route-serialization.ts:136 は不正な値を null に変換します。
- 報告（未検証）: 観察: Git 基点との差分では invite-contract は名前付きエラーと code を削除し、固定メッセージと field を持つ native Error に変更されています。invite-mail-boundary は固有の error name を失う一方、固定の configuration／delivery メッセージと失敗記録を維持しています。現行範囲で旧 mail error 名や契約 error 名を分類に使う consumer は見つかりませんでした。これは指定 snapshot との差分の証明ではありません。
- 報告（未検証）: 観察: mail boundary は provider や recorder の例外を固定メッセージへ変換し、記録内容を inviteId、kind、status に限定しています（src/control-server/invite/invite-mail-boundary.ts:172）。tests/unit/invite-lifecycle.test.ts:421、580、620、692 は拒否、記録、秘密値を含まないエラーを検査しています。静的確認の範囲で新たな privacy regression は確認できませんでした。
- 報告（未検証）: 提案: 契約 validator の予期された入力不正を明示的な結果として返し、Repository の各呼び出し箇所で既知の固定 field を付けて invalid-input に変換する方法なら、custom class や例外の inline metadata に依存せず分類できます。予期しない例外は入力不正と決めつけず、既存境界に合う安全な generic error に変換する必要があります。persisted-row は従来どおり invariant、その他の consumer はそれぞれの既存の拒否・再分類を維持してください。単に parseContract に field 引数を追加して全例外を捕捉するだけでは、予期しない例外の分類は改善されません。
- 報告（未検証）: 未確認: 指定 snapshot と現行ファイルのハッシュ照合、スナップショットとの差分、実行時テスト、指定範囲外の consumer は確認していません。変更対象は既存ファイル内の置換が中心で、今回の読解では分割が必要な独立責務の追加は確認されませんでした。旧経路の完全な不要性は snapshot 未確認のため断定できません。

## Follow-up

- runtime decision-sweep ディレクトリ内の native-error-cp-invite-before-20261102 の正確なローカルパスを提示してください。指定された 2 ファイルの SHA256 を照合した上で、prior snapshot との差分を判定できます。
