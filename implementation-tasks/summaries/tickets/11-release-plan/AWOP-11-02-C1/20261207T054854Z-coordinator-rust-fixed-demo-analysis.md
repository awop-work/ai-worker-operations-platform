# AWOP-11-02-C1 実行Summary

- Task: AWOP-11-02-C1
- Worker: coordinator
- Attempt: 固定Demo SourceのRust初期解析とMap公開の受入検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T05:48:54Z

## 実行結果

固定Demo Commit `504a6944aec65b5cf4e03c5cf47ed052c132bc58` の読み取り用コピーを使い、Rustのローカル運用CLIでDEMO Projectを2件作成した。認証されたブラウザーの初期解析開始要求をRust Control Planeが受理し、Runnerの認証付き受領要求から、同じBindingに結び付く本番形式の命令を取得した。認証情報と準備状態は専用DBに合成Fixtureとして用意した。

配布版0.2.4と同じRunnerソース `f2165f7` の通常解析Handlerに、応答の原文とダイジェストを渡した。隔離した登録、固定のGit reader、導入済み配布物のTypeScript構文解析器を使い、実Git treeからDraftを生成した。Runnerの製品シリアライザーが生成したDraftと結果を、Rust Control Planeの認証付き受信ルーターへ返した。Draftの取得、提出、確定が成功し、対象ProjectのMapは0から1になった。別ProjectのMapは0のままで、Map・解析Binding・Draft・Taskはいずれも0件だった。

旧Control Plane `7712161` のGeneric Analyzerは同じCommitから19件を候補にした。RustのDraftは18件で、除外された1件は `.env` だった。[現行のMap要件](../../../../../requirements/08-maps.md)が解析範囲とDraftからの除外を求める。残る18件はパス、モード、Git object ID、項目種別がすべて一致した。`.env` に対応するNodeは公開後のMapにもなかった。

## 変更Path

- なし。試験コードは共通開発基盤に保存し、Control Planeの検証用作業コピーから一時差分を取り除いた。

## 検証

- Runnerは `cargo test -p awop-runner --lib --locked --offline --no-run` でビルドし、生成した試験バイナリの固定Demo解析を1件非skipで実行した。
- Control Planeは `cargo test -p awop-control-plane --test browser_auth_http --locked --offline fixed_demo_git_draft_reaches_rust_map_confirmation -- --exact --ignored --nocapture --test-threads=1` で1件成功した。両者のProtocol固定先は `c0fc610`。ローカル専用PostgreSQLに80件のMigrationを適用し、終了時に専用DBと試験用ロールを削除した。
- 最初は旧試験の19件という期待値で停止した。旧版の実出力、RustのDraft、現行要件を照合し、18件と `.env` の非保存を個別に確認して再実行した。

## Findings

- Analyzerは固定CommitのGit treeを読んだ。ローカルGitの元チェックアウトは変更していない。Draftの取得結果に試験用認証情報とローカル絶対パスがないことを確認した。
- HTTPはControl Planeの認証付きルーターを試験プロセス内で呼んだ。Runner本体の常駐サービスと外部のTLS接続、Stagingの一般Taskはこの試験の対象外。

## Follow-up

- 既存CIの合成Source回帰と、固定Commit受入の恒久入口をRustへ移すまで、旧TypeScriptの受入・回帰ジョブは保持する。
