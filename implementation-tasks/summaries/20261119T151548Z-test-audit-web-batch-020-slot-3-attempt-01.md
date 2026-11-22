# test-audit-web-batch-020 実行Summary

- Task: test-audit-web-batch-020
- Worker: slot-3
- Attempt: f9e1a1e3-97c2-4d4a-911c-3d9a74e020f5
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:15:48.732Z

## 実行結果

静的監査: 宣言1件、実行時登録1件。主分類 A=1、B=0、C=0、D=0、E=0、F=0、U=0。動的なtest登録はなく、展開パラメータもない。実行状態とテスト価値は別の軸であり、分類AはCIで実際に成功したことを意味しない。

## 変更Path

- なし

## 検証

- 静的読取のみ（対象テスト、関連テスト、実装、対象Ticket、package.json、tsconfig、CI workflow）: 完了。テストやコマンドは実行していない。

## Findings

- 報告（未検証）: A — tests/project-navigation-label.test.ts:31「Project Maps navigation uses the project configuration label」。/projects/project-1/mapsで、未解決のsettings accessでは名前付きnavigationと読み込み中status・aria-busyがありmapsリンクがないこと、同期解決true後には同じnavigation内に正しいmaps href、aria-label「プロジェクト構成」、表示ラベル「プロジェクト構成」があることを検証する。実装上もsrc/app/projects/[projectId]/layout.tsx:75-103, :336-363で共通labelからこれらが生成される。ユーザーに見える遷移先・表示名とアクセシビリティ名を検出し、implementation-tasks/05-local-runner/tickets/AWOP-05-10-R50-web-navigation-ci.md:12-24が読み込み中と完了後の両状態、href、ラベルの回帰維持を明示するためAと判断する。同期thenableと独立した2回のrenderを使い、同一マウント上の実際の非同期状態遷移や実ブラウザ挙動までは証明しない。
- 報告（未検証）: 部分的重複: tests/console-navigation/navigation.render.test.tsx:98-110は同じ保留境界でstatusと全リンク不在を検出し、:182-200はmaps画面で同じaria-labelをactiveとして検出する。tests/console-navigation/sidebar.interaction.test.tsx:211-240は折りたたみ時のmaps hrefとaria-labelを検出する。ただし、いずれも対象ケースの通常表示におけるリンク内の可視ラベルまで同じ入力・観測結果で検証するものとは確認できず、ケース全体をBとはしない。単独の見た目のclass名への依存は実装詳細だが、複数assertのあるケース全体の価値とは区別する。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:3-7, :59-60のPR／main pushでnpm run checkを呼び、package.json:16-17がtsconfig.test.jsonによるコンパイル後、dist-test/tests/*.test.jsをnode --testで実行する。tsconfig.test.json:10-14は対象tests/**/*.tsを含み、対象はトップレベルの.test.tsなのでそのglobに該当する。先行ステップやlint・typecheckの成功が前提であり、実行実績は未確認。Dを裏付ける常時不成立条件は見つからない。別途CIのネストされたUIテスト収集は.github/workflows/ci.yml:62-71にある。
- 報告（未検証）: 参照baseline 5583733c9cd364f7ea29028c2b09e6de6e3f7992と現在の作業ツリーの厳密な一致は検証していない。提示された開始時情報は短縮commit 5583733とcleanを示すが、後続変更の有無を独立に確認したものではない。

## Follow-up

- なし
