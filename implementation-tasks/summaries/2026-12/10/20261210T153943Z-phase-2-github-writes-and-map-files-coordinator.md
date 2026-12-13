# GitHubへの書き込みと構成マップからのファイル閲覧

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-10T15:39:43Z

## 実行結果

[前回の引き継ぎ](./20261210T153248Z-phase-2-repository-link-permissions-coordinator.md)から二つの仕様が確定した。RunnerのPushとドラフトPR作成にはTaskを受領した本人のGitHub権限を使う。構成マップでファイルを選ぶと、利用者はその本文をAWOP内で読める。

## 変更Path

- `requirements/15-second-release.md`
- `requirements-phase-2-draft.md`
- `requirements-draft.md`

## 検証

第1リリースのFinalizerの認証と中断後の再開条件、構成マップのリポジトリ・相対パス・基準コミットを確認した。検討稿には、別アカウントでの書き込みを停止する例と、同名ファイルを続けて選んでも選択中の本文が表示される例を記録した。文書の相対リンクと見出しを照合し、`git diff --check` を確認した。実行試験は要件定義のため未実施。

## Findings

現行Webの `awop-web`（`c2b946f`）の `src/app/project-maps/repository-tree.tsx` はファイル名を表示する。第2リリースでは、ここからコード本文を開く操作が加わる。

## Follow-up

構成マップを見るProject参加者が非公開ファイルの本文を開く条件を決める。表示するコードの版については、解析時点のコミットを使う案がある。
