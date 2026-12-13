# 第2リリースのRunner配布範囲と更新操作

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T03:24:05Z

## 実行結果

MacとWindowsの利用者が、ホストにRunnerアプリを入れずにLinux devコンテナ内で一般Taskを受領・実行し、結果を返せることを第15章に収録した。最初の検証環境はMacとし、Windowsに直接インストールするアプリの配信は将来目標とした。devコンテナ版に画面付きアプリを同梱する場合は、そのアプリ内から同じコンテナのRunnerを更新できることを要件とした。

## 変更Path

- `requirements-phase-2-draft.md`
- `requirements/15-second-release.md`
- `requirements-draft.md`

## 検証

3文書の対象環境、検証順、画面付きアプリの提供条件を突き合わせた。相対参照251件のリンク先と指定された見出しが存在し、要件目次の `git diff --check` と3文書の空白検査が通った。今回は要件定義のため、実機での更新・Task実行は未検証。

## Findings

第1リリースの配布対象はApple Silicon上のmacOS。Mac版の既存の更新ボタンは、開いた配布物とインストール済みRunnerの版が異なるときに表示される（Runner `9e82198`、`native/runner-onboarding.swift`）。第2リリースでdevコンテナに画面付きアプリを同梱するかと、共通CLIの更新コマンド案 `awop-runner update` の採否は未決。

## Follow-up

再承認の持ち越しについては、契約で除外した画面を新たに対象にする例を検討稿に記録した。依頼者と担当者を別人にして、新しい契約と計画で同じTaskを再開できることのStaging確認を公開条件に含めるかは、依頼者の判断を待つ。
