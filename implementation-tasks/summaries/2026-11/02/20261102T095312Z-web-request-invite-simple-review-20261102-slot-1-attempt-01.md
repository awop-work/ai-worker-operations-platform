# web-request-invite-simple-review-20261102 実行Summary

- Task: web-request-invite-simple-review-20261102
- Worker: slot-1
- Attempt: 623964b1-7e80-43b4-8afd-d6679f7ecb61
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T09:53:12.709Z

## 実行結果

読み取り専用レビューで、エラーコードの許可リスト欠落と、信頼できないアクセサーの処理に関する問題を確認しました。ファイルは変更していません。

## 変更Path

- なし

## 検証

- 指定された baseline.json の対象ファイルと現行 source・tests の比較: 実施。baseline.json は指定 web ディレクトリの親にあり、記載された対象を確認しました。
- テスト実行: 未実施。レビュー契約は読み取り専用で実装の実行を禁止しています。

## Findings

- 報告（未検証）: [P2] Request Center と承認のエラー分類にコードの許可リストがありません。src/app/request-center/request-center-api.ts:45-58 と src/app/request-contract-approval-api.ts:117-130 は、公開された各 ERROR_KIND を持つ Error の message を任意の文字列のままコード型へキャストします。比較対象には両方の許可リストがあり、招待側にも残っています。例えば依存先が同じ kind で UNKNOWN_CODE を投げると、未知エラーとして UNAVAILABLE に正規化されず、そのまま伝播します。両分類器で許可コードを検証し、未知コードのテストを追加する必要があります。
- 報告（未検証）: [P2] Browser API エラーのメタデータにアクセサーが設定されると、正規化自体が例外で中断します。src/browser/api-client.ts:14-26 のファクトリーは変更可能な Error を WeakSet で認識し、src/app/request-center/request-center-api.ts:299-316、src/app/request-contract-approval-api.ts:722-725、src/app/invite-acceptance/invite-acceptance-api.ts:208-216 は認識後に code・status・serverCode を直接読みます。公開ファクトリーで作ったエラーのプロパティを投げる getter に置き換えた依存先からの例外は、UNAVAILABLE 等に変換されず getter の例外になります。メタデータを安全に読み取るか、生成時に変更不能にし、各フローで検証する必要があります。
- 報告（未検証）: [P2] Request Center のアクセサーテストは status と reason を実際には検査していません。tests/request-center/api.test.ts:20-27 の cause.kind は文字列ですが、分類器は src/app/request-center/request-center-api.ts:52-53 で Symbol を要求するため、status・reason の descriptor を読む前に拒否します。有効な REQUEST_CENTER_ERROR_KIND を設定して各アクセサーを検査する必要があります。

## Follow-up

- なし
