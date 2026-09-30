# AWOP-09-21-C9: Integration Confirmationの手動PR／Commit入力を表示する

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/09-interface-and-artifacts.md`（09-interface-and-artifacts、12-acceptance-scenarios AC-17、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C8
- 所有Repository：`awop-web`

## 目的

Integration Confirmationの手動PR／Commit入力を表示する。

## Write Scope

- `src/app/project-dashboard/project-dashboard.tsx`
- `src/app/project-dashboard/project-dashboard-logic.ts`
- `src/app/project-dashboard/project-dashboard.module.css`
- `src/app/project-dashboard/project-dashboard-api.ts`
- `src/app/projects/[projectId]/tasks/`
- `tests/`

## 対象

- [x] Integration Confirmation時だけRepository、PR番号またはCommit SHAを手動入力できる
- [x] 照合中・不一致・再取得・追加Evidence・取消しの結果をTask Assigneeへ表示する

## 対象外

- GitHub Repository Picker、PR自動検索

## 受け入れ条件

- [x] 候補を自動生成せず、入力の取消し・再入力ができる
- [x] 指定だけでは完了表示にせず、照合失敗理由を示す
- [x] 権限外には操作を出さない
- [x] 操作はTask進行情報の「統合確認」から開く既存モーダルに集約し、Task詳細へ別の常設パネルを追加しない
- [x] 見出し・入力項目・状態・失敗理由は日本語で表示し、英語の重複タイトル、内部理由／操作コード、補助説明文を表示しない

## 検証

- [x] 入力・取消し・失敗・成功のInteraction Test

## 実装メモ

所有Repositoryは`awop-web`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

## Coordinator Review（readiness）

依存C8はDONE。WebのTask詳細／入力Scopeに既存の差分がないことを確認した。別Scopeにある既存のAGENTS、依存設定、生成Test出力は保持し、このTicketのWrite Scope内だけを変更する前提でREADYとする。

## Coordinator Review（dispatch attempt）

`_dispatch`はRuntime Web WorktreeがCoordination Branch `coordination/awop-09-21-implementation`と一致せず拒否した。実Worktreeは旧Branch`coordination/awop-09-19-ui-review-followup`上で、別所有者のScope外差分・生成物も残る。attemptは開始されていないためTicketは`READY`を維持する。未保存差分の移動・破棄やWorktree切替は行わず、安全なRuntime Worktree準備ができた時点で再Dispatchする。

## Coordinator Review（dispatch recovery）

旧Web WorktreeのBranch／HEADと全差分を保全したままRuntimeのstale-worktreesへ移した。旧Branchはmainに未統合で、developにもPR #13の統合以後のCommitが残るため削除しない。新しいRuntime Web Worktreeを`origin/develop`の`bd60a54`から`coordination/awop-09-21-implementation`として作成し、clean状態と`git diff --check`を確認した。`_dispatch`はworker-1へattempt 1を割り当て、C9は`IN_PROGRESS`。

## Coordinator Review（attempt 1）

partial Reportを回収し、報告された7 Pathが実差分と一致すること、`git diff --check`成功を確認した。旧Web Worktreeに残るlockfileと一致する依存を一時参照してNode 24.18.0／npm 11.16.0で`npm run check`を実行したが、Lintが`ManualIntegrationConfirmation.tsx`の73行目と240行目でEffect内の同期的state更新を検出したため失敗。型検査・Interaction Test・Buildは未実行。C9は`IN_PROGRESS`のまま修正・検証を継続する。

## Coordinator Review（attempt 2）

completed Reportを回収した。Lint・Typecheck・対象Test 5件・Buildは成功したが、既存の`TaskProgress`から開く`IntegrationConfirmationPanel`モーダルとは別に、Task詳細へ常設パネルを追加していた。さらに英語の分類見出し、重複見出し、内部理由コード、補助説明文を追加し、既存の画面要望に合わない。C9は`IN_PROGRESS`のまま既存モーダルへ統合し、利用者向け文言を整えて再検証する。

## Coordinator Review（attempt 3）

completed Reportを回収した。最初の`_collect`は`project-dashboard-logic.ts`がWrite Scope外として拒否したため、実差分にある手動入力値の検証ロジックを確認してWrite Scopeへ追加後、正常に回収された。Worker報告のLint・型検査・focused Interaction／Render Test・Build・`git diff --check`は成功。既存の進行情報から開くモーダルへ手動入力が入り、常設パネル・英語タイトル・内部理由コードは見当たらず、入力、取消し、再入力、権限外非表示、照合後もTask完了を断言しない挙動を確認した。

ただしモーダル内で状態を見出しと別の状態文に重ねており、`検証済みの内容：確認済み`も状態と重複している。`基準の変更：共有先の基準で確認した変更`等は具体的な値を示さない汎用説明であり、「補助説明文なし」の受入条件を満たさない。これらを除き、状態・実データ・必要な失敗理由だけを一度ずつ表示する修正を依頼する。C9は`IN_PROGRESS`のまま継続する。

## Coordinator Acceptance（attempt 4）

completed Reportと実差分を確認した。状態見出しと重複する文、検証内容の重複表示、実値を示さない変更説明は削除され、Repository・基準Branch／Commit・検証内容識別子・共有先Commit・日本語の必要Evidence／理由が表示される。既存のTask進行情報から開くモーダルに手動入力を集約し、権限外操作を隠し、指定だけでTask完了と表示しない挙動をInteraction／Render Testで確認した。Worker報告のLint、Typecheck、focused Test 36件、Render Test 33件、Build、`git diff --check`はいずれも成功。対象Pathは更新済みWrite Scope内。C9を`DONE`として受け入れる。
