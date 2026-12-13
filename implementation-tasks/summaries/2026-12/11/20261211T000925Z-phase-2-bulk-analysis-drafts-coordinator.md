# 一括再解析で一部のリポジトリだけ成功した場合

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T00:09:25Z

## 実行結果

複数リポジトリを1回の操作で再解析する要件を第15章に記載した。Webが成功してAPIが失敗した場合、利用者はAPIの再試行を待たずにWebの下書きを確認できる。確定は従来どおりProject Adminが明示操作で行う。

## 変更Path

- `requirements-phase-2-draft.md`
- `requirements/15-second-release.md`
- `requirements-draft.md`

## 検証

第8章§13.8の確定権限、第9章§14.3の下書き表示と確定手順に照合した。検討稿・第15章・目次の参照先を確認し、`git diff --check` を実行した。今回の変更は要件文書に限る。

## Findings

選択中のリポジトリが下書き確認待ちになると、現行のWebは開いていた進捗モーダルを閉じ、構成画面の下書き欄を表示する。解析結果を受け取った時点では、現行マップは更新されない。

## Follow-up

一括再解析で別のリポジトリも成功したとき、確認中の下書きを表示したまま完了を知らせるか、表示先を自動で切り替えるかは未決。
