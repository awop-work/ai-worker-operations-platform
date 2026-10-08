# AWOP-03-11: チャットの結果からモーダルで確認・承認

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：利用者追加指示、AWOP-03-10
- 対応AC：該当なし
- 依存：AWOP-03-10

## 目的

影響結果とタスクの仕様を、準備完了後のチャット返答からモーダルで確認できるようにする。

## Write Scope

- `src/app/request-contract-approval.tsx`
- `src/app/request-contract-approval.module.css`
- `src/app/request-impact-analysis.tsx`
- `src/app/request-impact-analysis.module.css`
- `src/app/request-review-dialog.tsx`
- `src/app/request-review-dialog.module.css`
- `tests/request-contract-approval.test.ts`
- `tests/request-contract-approval/scope.integration.test.ts`
- `tests/request-impact-analysis-ui.test.ts`

## 受け入れ条件

- [x] 準備できた影響結果と仕様をクリック可能なチャット返答として表示し、常設詳細を除く。
- [x] 影響確認は手動開始と参考閲覧を維持し、結果の詳細をモーダルに表示する。
- [x] 仕様モーダル内で既存のRequester承認・再承認と失敗表示を行い、古い版への承認を拒否する。
- [x] 閉じる、Escape、focus移動・復帰、画面切替を扱い、自動承認・新しい保存状態を追加しない。

## 検証

- [x] 関連表示・操作・古い版・取消Test、型検査、変更Path Lint、差分確認。

## 検証結果

- Web関連Test 58件成功（明示的な承認・古い版拒否、非表示からモーダル表示、Escape／Tabを含む）。型検査・変更Path Lint・本番Build・差分確認成功。
- 稼働中のローカルWebへSource 6ファイルを反映。実ブラウザでの表示・focus復帰は未確認。Runner・API・DBの変更なし。
