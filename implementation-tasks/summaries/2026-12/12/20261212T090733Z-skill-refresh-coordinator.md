# 開発規約とスキルの一括点検

- Worker: Coordinator
- Attempt: 手動記録／skill-refresh
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-12T09:07:33Z

## 実行結果

既存13件を点検し、5件の手順と共通の入口を改訂した。原因調査・要件レビューの2件を追加した。軽微な修正に一律で求めていた全文読解や定型報告を外し、影響を判断できないときの調査と必須検証を残した。製品要件は変更していない。Commit・PRなし。

## 変更Path

- `AGENTS.md`
- `.agents/skills/README.md`
- `.agents/skills/readable-maintainable-code/SKILL.md`
- `.agents/skills/readable-maintainable-code/references/implementation-workflow.md`
- `.agents/skills/readable-maintainable-code/references/change-and-review.md`
- `.agents/skills/awop-ticket-delivery/references/validation-ownership.md`
- `.agents/skills/choose-effective-tests/SKILL.md`
- `.agents/skills/ui-ux-pro-max/SKILL.md`
- `.agents/skills/typesafe-ai/SKILL.md`
- `.agents/skills/root-cause-analysis/SKILL.md`
- `.agents/skills/requirements-review/SKILL.md`

## 検証

- `git diff --check` と新規2文書の空白検査に合格。作業開始時の未コミット変更を保全した。
- 15件のYAML、一覧との一致、規約を含むMarkdown 42件のコードブロックとローカルリンク85件を確認した。UI検索の例6件はシェル構文と引数を照合し、スクリプトは実行していない。
- `SKILL-QUALITY-1212` と `SKILL-DIAGNOSIS-1212` の第2試行を受け入れた。局所修正、共有状態、必須テストの未実行、一覧の重複、締切の版差、PR・Ticketとの使い分けを照合し、全8条件に合格した。

## Findings

両タスクの初回は子の実行モードでファイル変更の承認要求が失敗し、変更はなかった。Coordinatorが原稿を編集し、第2試行は読み取り専用で検証した。実案件での所要時間や判断の精度は測定していない。

## Follow-up

なし。
