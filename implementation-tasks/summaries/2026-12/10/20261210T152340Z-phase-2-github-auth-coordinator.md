# 第2リリースのGitHub認証と非公開リポジトリ連携

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-10T15:23:40Z

## 実行結果

GitHub Appを使う認証に改め、個人とOrganizationのどちらが所有する非公開リポジトリもWebから連携できることを要件に記録した。利用者はURLで対象を指定し、Appと本人の両方がアクセスできるリポジトリを連携する。既存Projectへの追加には、そのProjectの管理権限を求める。

## 変更Path

- `requirements/15-second-release.md`
- `requirements-draft.md`
- `requirements-phase-2-draft.md`

## 検証

第1リリースの本人識別、リポジトリの重複登録制限、構成マップの閲覧権限、初期解析の予約条件を照合した。既存ユーザーのProject所属、担当Task、Runnerを引き継げることと、利用が許可されていない非公開リポジトリを登録できないことを、切り替え時の検証項目に記録した。

## Follow-up

Organizationのリポジトリを登録する本人に求めるGitHub側の権限と、RunnerによるPush・Draft PR作成に使う認証方式は未決定。
