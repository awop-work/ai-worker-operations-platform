# 設定・Map承認の読取エラー整理

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-02T00:41:10Z

## 実行結果

Project設定とMap承認の読み取りで、呼び出し元が一律に安全な失敗として扱う専用エラー生成と送出専用関数を削除した。通常の `Error` を直接送出し、既存の固定メッセージと呼び出し元の失敗処理を維持した。

## 変更Path

- `src/control-server/persistence/project-settings-read-repository.ts`
- `src/control-server/persistence/map-change-approval-reader.ts`

## 検証

- 分離コピーで変更PathのLint、関連テスト61件と対象DBテストの型検査が成功、skip なし。
- 反映後、対象2ファイルが検証したコピーと一致し、`git diff --check` が成功。
- 対象の実DBテストは未実施。

## Findings

- 設定画面・Finalizerは読取失敗をそれぞれ安全な失敗へ変換し、Map承認は読取失敗を承認不能として扱う。初期化時の設定不備も従来どおり拒否する。
- 全体のDB検証と受入は未了。

## Follow-up

- 対象の設定・Map承認の実DB検証と独立レビューを含め、全体の確認を続ける。
