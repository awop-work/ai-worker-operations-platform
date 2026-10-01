# AWOP-09-11-R6: stash復元時のdevelop競合を解消

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 関連親チケット：AWOP-09-11
- 依存：AWOP-09-11-R5、AWOP-02-10-C2
- Execution Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/awop-stash-restore-20261001
- Integration target：develop

## 目的

利用者が整理時のstash反映を依頼。通常Webの最新developにapplyすると下記4ファイルで競合。Coordinatorが復元された37 Pathを最新develop基準のWorker Worktreeへコピー済み。Updated upstreamは最新develop、Stashed changesは未提出の画面レイアウト・文言・招待処理修正。両方の変更を保持し、競合箇所だけを解消する。新しい機能や要件を追加しない。

## Write Scope

- src/app/project-settings/project-settings.module.css
- src/app/project-settings/project-settings.tsx
- tests/project-settings/api.test.ts
- tests/project-settings/render.integration.test.ts

## 受け入れ条件

- [x] 最新developのProject／Member削除とTASK_PLANNER廃止の挙動・既存Testを保持
- [x] stashの日本語表記・設定画面構造と招待関連Testを保持
- [x] 4ファイルの競合Markerなし、型検査と既存関連Testが成功

## 制約

Coordinatorが通常Webへ4ファイルのみ戻して最終受入。外部接続・依存Install・Commit・Pushは禁止。正式Ticket／Summaryは変更しない。他の33 Pathを変更しない。Git common directoryからstash@{0}とその親、origin/developをread-onlyで参照し、競合各側の目的を確認する。最新developの削除UIと追加Role廃止を古いstashで復活・欠落させない。Test削除／Skip／新Test追加／無関係な改善は不要。成功済み全体Buildは繰り返さずTypecheckとproject-settings既存Testに絞る。Sourceに競合Markerがあるため、通常Worktreeは読取のみでWorker Worktreeに出力する。

## Coordinator受入

Reportと実差分を確認し、通常Webへ解消した4ファイルだけを戻した。対象外33 Pathはコピー前後で一致。最新developの削除Panel／削除API TestとTASK_PLANNER廃止検査を保持し、stashの招待Test・表示変更を復元。Typecheck、Lint、設定画面41 Test（0失敗・0Skip）、diff checkが成功。通常WebのGit競合は0件で、未コミット変更として保持した。Control Planeのstashも競合なく反映し、diff check成功。Commit／Push／Deployは行っていない。
