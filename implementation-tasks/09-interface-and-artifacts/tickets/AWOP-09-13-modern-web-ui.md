# AWOP-09-13: Tailwind CSS／shadcn/uiによる既存Web全画面の段階的Modern UI化

- 状態：DONE
- 優先度：P1
- 見積もり：19人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14
- 依存：AWOP-09-11、AWOP-09-12（R2を含む受入済み成果）
- 所有Repository：`awop-web`

## 目的

既存Webの全画面を、Tailwind CSSと必要最小限のshadcn/ui部品を使った柔らかく明快なUIへ段階的に更新し、既存の機能・認可・状態・情報階層を保つ。

## 対象

- [x] Tailwind CSS／shadcn/uiを既存Next.js構成へ導入し、既存Console v7の色・余白・Typographyと共存する共有Token／部品を用意する
- [x] Project Navigation／Dashboardから着手し、Project一覧・Landing・Task詳細・Request承認・Human Gate・Project／Runner設定まで既存の全画面へ適用する
- [x] Loading、Empty、Error、WAITING、disabled、成功、権限別表示と解除手順を保つ
- [x] Desktop／小画面、長文、Keyboard／Focus、reduced-motionに対応する

## 対象外

- 未実装画面・新規Route／API、擬似Data、業務規則・認可契約・DB／Runner／Protocolの変更
- Prototype Runtime、外部Font／CDN、全Componentの無差別なLibrary置換
- 09-12を含む`main`への直接Mergeや既存Branchの削除

## 受け入れ条件

- [x] 既存の全画面で余白・Typography・Surface・操作部品・状態色が一貫し、Dashboardでは判断待ち→作業→システムの優先順位を保ったまま硬さと詰まりを減らす
- [x] shadcn/ui由来の部品が実際の画面で使われ、Tailwind Utilityと既存CSSの役割が明確で、重複した視覚規則や無用な依存を残さない
- [x] 既存のRead Model、same-origin `/api/*`、認可による操作の非表示、disabled理由、Error復帰、状態遷移を退行させない
- [x] 1440pxと正確な390pxで主要状態と長い識別子を描画し、横溢れ・重要操作の欠落がなく、Keyboard Focusとreduced-motionを確認する
- [x] 追加依存、Build、Typecheck、Lint、対象render／interaction Test、統合回帰と`git diff --check`が成功する

## 検証

- [x] 各子Ticketの局所Test／Buildと実差分を確認する
- [x] 統合Snapshotで全体Check、Desktop／小画面の実Component＋実CSS描画、代表状態・Focusを確認する
- [x] 09-12成果からの差分と業務・API・認可非変更、追加依存の用途を確認する

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-13-C0](./AWOP-09-13-C0-tailwind-shadcn-foundation.md) | 3 | AWOP-09-12 | DONE |
| [AWOP-09-13-C1](./AWOP-09-13-C1-dashboard-navigation.md) | 5 | C0 | DONE |
| [AWOP-09-13-C2](./AWOP-09-13-C2-project-task-request.md) | 5 | C1 | DONE |
| [AWOP-09-13-C3](./AWOP-09-13-C3-gates-settings.md) | 5 | C1 | DONE |
| [AWOP-09-13-R1](./AWOP-09-13-R1-responsive-css-dedup.md) | 1 | C2、C3 | DONE |

同じWeb Worktreeの共有CSS／Componentを変更するC0→C1→C2の順に進める。C3はC1後に差分Scopeを再確認して開始する。親は子の受入と統合描画・回帰確認後にのみ受入する。

## Coordinator開始記録（2026-09-24）

- 利用者は既存Web全画面の段階的Modern UI化（Dashboard／Navigationから着手）を選択し、npm公開Registryからの必要Package取得、`package.json`／Lockfile／PostCSS設定／UI Source変更、固定`@awop/protocol` Git依存の解決時に限るGitHub接続を許可した。Credential・製品Dataは送信しない。
- Group BranchはSpec／Webの`coordination/awop-09-13-modern-ui`、Integration targetは各Repositoryの`main`。09-12の受入済みだが未統合のHeadから派生し、09-12の先行統合を後続PRのGateとする。既存の09-12 Branchと無関係なSpec未コミット差分は保持する。
- 対応要件は既存画面の視覚・操作品質であり、新しい業務画面やAPIの追加は含めない。

## Coordinator進捗（2026-09-24）

- C0はattempt-03 partial後に依存環境を整え、通常のTypecheck／Lint／Test 9/9／Buildを確認した。attempt-04 completed Report、Write Scope内9ファイル、既存CSS・Focus・狭幅規則の維持を照合して`DONE`へ受入し、Web Group Branchへ`aa19d08`をCommitした。
- C1〜C3を受け入れた。C2／C3の実Component＋実CSSをChromeで1440px／390px、長い識別子、Focus、reduced-motionまで確認した。C2の補助render Typecheck aliasを修正し、Web統合SnapshotでNode 24の`npm run check`が成功した。
- 親のCSS重複なし条件に対し、Dashboard系390px規則に重複宣言が残ったため、Write Scope 1ファイルのR1を追加した。R1受入後に親を最終判定する。

## Coordinator最終受入（2026-09-24）

- C0〜C3とR1のcompleted Report、実差分、Write Scope、各局所Test／Buildを確認してすべて`DONE`にした。R1は重複宣言1行のみ削除し、Project一覧／Dashboard／Task詳細を1440px／390pxで再描画して退行なしを確認した。
- Web Group Branchの統合SnapshotでNode 24の`npm run check`（Lint、Typecheck、Test 9/9、Build）と補助render Typecheckに成功した。対象render／scope TestはC1 19件、C2 41件、C3 31件の成功記録を確認した。
- 実Component＋実CSSをChromeでLanding、Project一覧、Dashboard、Task詳細、Request承認、Human Gate、Project／Runner設定の1440px／390pxに描画した。長い識別子でもDocument横溢れなし。GateのTab順はNavigation→Inbox→判断入力→コメントまで確認し、reduced-motionを有効にした。
- 09-12 Headからの変更はWebの依存／Build設定、共有UI基盤、表示CSS・Layout Class、表示Testに限られ、業務・API・認可・状態遷移の実装は変更していない。shadcn由来BadgeをDashboardで使用し、Tailwind Utilityは部品内、既存CSSは画面固有Layoutを担当する。追加Packageはその基盤に使用するものに限定した。
- 本受入はローカルGroup Branch上の実装完了であり、09-12の先行統合を前提とするPR・mainへのMergeは別工程。実認証Sessionによる手操作は未実施。
