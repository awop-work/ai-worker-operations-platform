# web-api-operation-results-review-20261102 実行Summary

- Task: web-api-operation-results-review-20261102
- Worker: slot-1
- Attempt: 0f62e746-2272-4bcd-b26a-15a43e3af8d0
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-02T12:48:49.105Z

## 実行結果

候補と現行実装を読み取り専用で比較した。Project Settings の fallback mutation、権限読み取り、Task Assignment の同時応答などを確認したが、候補全体と変更テストの網羅的なレビューは完了していない。ファイルの変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- 現行 src/tests と候補ファイルの静的比較: 一部完了。baseline.json は契約に記載された web ディレクトリ内ではなく、その親ディレクトリに存在した。

## Findings

- 報告（未検証）: ［保守性・テストの移行残り］候補 web/tests/human-gates/api.test.ts:52-65 の FixtureClient は旧来の生 payload を返し、client() が成功結果で包む互換リレーを残している。この fixture の override から {ok:false,...} を返すと transport failure ではなく成功 payload として扱われるため、operation-result の失敗分岐を直接表現できない。fixture 自体を BrowserApiResult を返す形に移行し、失敗と成功をそのまま渡すのがよい。
- 報告（未検証）: ［既存の制約］候補 web/src/app/project-dashboard/task-assignee-api.ts:151-155 は、client が注入された場合に receiptAwareFetchUsing を通らず、409 の受領拒否理由と再試行時刻を取得できない。現行 src/app/project-dashboard/task-assignee-api.ts:147-153 も同じ制約を持つため、今回の回帰ではない。通常の fetch 経路の同時応答は候補 tests/task-assignment/api.test.ts:43-59 で個別に検証されている。
- 報告（未検証）: ［既存の分岐差］候補 web/src/app/project-maps/project-maps-api.ts:261-265,284 では、注入 client の mutation は conflictCode を使う一方、fallback fetch の 409 は conflictCode を渡さない。現行 src/app/project-maps/project-maps-api.ts の fallback にも同じ差があり、今回の回帰ではない。両経路で同じ操作結果を返すよう整理できる。
- 報告（未検証）: ［確認できた事実］候補 web/src/app/project-settings/project-settings-api.ts:954-1004 の fallback は same-origin credentials、no-store、CSRF header、JSON body と error/reasonCode を維持しており、候補 tests/project-settings/api.test.ts:1095-1119 に対応する検証がある。必須読み取りの失敗を返す race は同ファイル:1044-1045,1082-1113,1320-1336 にあり、任意の members/invites は失敗を各リソースの状態に変換している。
- 報告（未検証）: ［確認できた事実］候補の Browser API client から旧 custom error factory と WeakSet registry は削除されている。実装全体に同種の仕組みが残っていないことについては、網羅的な確認を完了していない。

## Follow-up

- 残りの候補実装と変更テストを、HTTP status と server code、invalid response、CSRF、冪等性、表示結果の観点で継続レビューする。
- 候補は未適用であり、指定された読み取り専用制約のため、型検査・テストによる実行時検証は未実施。ユーザーのリファクタリング指示の全文も契約内には示されていない。
