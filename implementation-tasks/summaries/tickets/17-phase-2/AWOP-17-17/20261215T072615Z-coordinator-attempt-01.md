# 多言語の静的解析と構成マップへの接続状況

- Worker: coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-15T07:26:15Z

## 実行結果

[Rubyの宣言と参照](../../../../17-phase-2/tickets/AWOP-17-17-C10.md)を提供目標に追加した。13言語のうち、ソースから実際に関係を取り出せたのはTypeScriptとJavaScriptの2言語。残る11言語は、解析結果を模したデータを使い、保存から版別の表示までを調べた。

## 変更Path

要件 `requirements/08-maps.md`、`11-release-plan.md`、`12-acceptance-scenarios.md`、`17-second-release.md`、基本設計 `basic-design/08-operations.md`、第2フェーズのチケット一覧、着手順、要件対応表、解析と結合検証の該当チケット。既存の版別資料、提案原文、解析器の実装は変更していない。

## 検証

- Runner `2fa530b170` の `crates/awop-runner/src/analysis/git_snapshot.rs` と `supervisor.rs` で、対象ファイルの情報収集とソース本文の受け渡しを区別した。現行の解析器に渡す本文はTypeScript・JavaScript系に限られる。

- Runnerの依存をオフラインで一括導入する際にキャッシュが不足したため、固定版の資材から一時領域に作成した解析環境を使った。`node --test` で既存5件に合格。TypeScriptとJavaScriptで各3ファイルを解析し、別名の再公開を経た読み込み2件、関数呼び出し1件、未解決1件をそれぞれ確認した。

- Rust、Go、Python、Java、Kotlin、C、C++、C#、PHP、Swift、Rubyの各拡張子で、関数とモジュール、読み込み、呼び出し、未解決参照を含む合成グラフを用意した。Repository Map `deb3d90ea8` の保存処理、専用PostgreSQL 16、Control Plane `3a3eecd753` の認可付き履歴APIとWeb `368fa29b9e` の表示処理を通した。初回、改名、再更新、変更なしの4版について、`cargo test` で11件、型検査後の `node --test` で11件合格した。試験用DBは終了した。

## Findings

追加11言語で確認したのは共通形式の合成データを受け取った後の動作である。各言語のソースを解析して保存できたことを示す結果ではない。登録済みRunnerを使った実行とブラウザでの操作は未実施。

## Follow-up

[親チケット](../../../../17-phase-2/tickets/AWOP-17-17.md)で言語別に入力選択、解析器の呼び出し、未解決の扱い、実際の解析結果の保存と表示を確認する。追加したRubyの見積もりは類似する単独言語の実行単位を参考に4人日とした。
