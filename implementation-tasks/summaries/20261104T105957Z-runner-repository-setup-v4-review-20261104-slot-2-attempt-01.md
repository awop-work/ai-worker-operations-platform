# runner-repository-setup-v4-review-20261104 実行Summary

- Task: runner-repository-setup-v4-review-20261104
- Worker: slot-2
- Attempt: 59b27230-9bdd-4af6-9d8a-d9768c9ce341
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T10:59:57.429Z

## 実行結果

読み取り専用レビューで、認可応答のオブジェクトに無制限の複製が発生する問題を確認した。登録処理の実装は指定された読み取り範囲外のため、保存前の検証を含む全経路の確認は完了していない。

## 変更Path

- なし

## 検証

- git diff / git show と指定範囲のソース・テストの確認: 読み取り専用で実施。テスト、実 Git 操作、Keychain、native integration は契約に従い実行していない。
- 先行作業 Summary の確認: 先行作業では typecheck と差分チェックの成功が報告されているが、対象 unit tests は未実行と報告されている。本レビューで成功を再確認していない。

## Findings

- 報告（未検証）: [P2] 認可応答の binding と repository はプロパティ数を制限せず複製される。src/runtime/runner-repository-setup.ts:74-82 の record() は Reflect.ownKeys の全結果を走査して snapshot に定義し、同ファイル:217-220 では fields を指定せずにサーバー応答の両オブジェクトへ適用している。大量の余分なプロパティを含む応答では、後続の検証で拒否される前に追加のメモリと処理時間を消費する。配列の各階層にある 1000 件の制限ではこの経路を抑えられない。提案: 許可フィールドを指定して不要なキーを複製前に拒否し、応答サイズの境界も検討する。
- 報告（未検証）: 観察: catalog 配列は各階層で長さを一度読み、1000 以下に制限した上で、入力の map や species を呼ばずに要素を処理する。疎配列の穴は維持され、検索時は穴を無視する。例外を投げる length、has、get と疎配列を対象としたテストが追加されているが、実行結果は未確認。
- 報告（未検証）: 観察: setup は選択前に登録情報と credential を取得し、catalog と認可応答の Project、Repository、Runner、owner を照合する。ローカル選択の検査は認可要求前に行い、保存後は checkpoint を記録してから COMPLETE_SETUP を通知する。予期しない例外の code は shell の出力に採用されず INPUT_INVALID に変換される。
- 報告（未検証）: 観察: remote 正規化は GitHub の大文字小文字、URL、scp 形式、bare identifier の既存処理を引き継ぎ、Git origin には bare identifier を許可しない。既存テストには不正 URL が bare identifier にフォールバックする挙動も明記されている。

## Follow-up

- 指定範囲外の src/initial-analysis/repository-binding.ts を読み取り範囲に追加し、二度目のローカル検査、ALLOWED／ACTIVE と owner の検証、および保存処理を直接確認する。
- 許可された検証環境で対象 unit tests を実行し、実 Git、Keychain、native integration は別途その結果を記録する。
