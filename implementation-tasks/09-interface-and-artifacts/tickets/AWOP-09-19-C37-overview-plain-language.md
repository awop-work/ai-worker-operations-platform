# AWOP-09-19-C37: 概要の進行中表示と利用者向け構成

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19
- 依存：AWOP-09-19-C3、AWOP-09-19-C7、AWOP-09-19-C31
- 所有Repository：`awop-web`

## 目的

概要を「進行中」の承認と本人Taskで読める画面にし、現在のProject構成をAI用語に詳しくない参加者にも伝わるようにする。

## Write Scope

- `src/app/project-dashboard/project-dashboard.tsx`（概要Componentと概要で共有する表示Helperに限る）
- `src/app/project-dashboard/project-dashboard.module.css`（概要Layoutに限る）
- `src/app/project-dashboard/project-dashboard-logic.ts`（概要表示Labelに必要な範囲）
- `tests/project-dashboard/dashboard.integration.test.ts`
- `tests/project-dashboard/render.integration.test.tsx`
- `tests/project-dashboard/logic.test.ts`

## 対象

- [ ] 「あなたの対応」と「現在の作業」を一つの「進行中」にまとめ、子見出しを「承認」「タスク」とする。件数には「件」を付ける
- [ ] 本人が担当する未完了Taskだけを「進行中」に表示し、完了・キャンセル済みTaskを除く。Project全体Task一覧への導線を保つ
- [ ] 「あなたの判断待ち」など判断主体が分かりにくい補助文、内部工程、Queue順位、生の内部IDを通常表示から外す
- [ ] 「システム > 現在の構成」は保存された基準と作業中の更新が分かる日本語へ整理し、英語の内部状態・AI用語をそのまま表示しない
- [ ] 見出しの重複と不要な補助文を外し、同一画面内の本文幅・Card幅を揃える

## 対象外

- Project全体Task一覧とTask詳細の編集（後続Ticket）
- Dashboard／Map API、DB、Map本体画面、ナビゲーション変更（C36）
- 本人以外のTaskを本人の担当として推測表示すること

## 受け入れ条件

- [ ] 進行中の「承認」「タスク」が一つのまとまりで読め、本人の未完了TaskとProject全体Taskを混同しない
- [ ] 構成の状態・基準・更新が日本語で分かり、内部工程・生ID・Queue順位・重複見出しが通常画面にない
- [ ] 本人識別・承認・Mapの取得失敗時も他人の非公開情報を表示せず、再試行できる
- [ ] 390px／768px／1440pxで横はみ出しがなく、Keyboardで主要導線を辿れる

## 検証

- [ ] 対象Render／Interaction Test、Typecheck、Lint、Build、`git diff --check`
- [ ] CoordinatorのChrome 3幅と本人Task・承認・構成状態の確認

## 実装メモ

C30のPreview FixtureとはWrite Scopeを分ける。C35で使う「プロジェクトの構成と影響」などの利用者向け名称との整合を確認する。Task一覧／詳細も同じSource Fileにあるため、このTicketではそれらのComponent本文を変更せず後続を逐次化する。

## Coordinator Acceptance

attempt-01の概要表示をChromeで390px／768px／1440px確認し、横はみ出しなし。進行中に完了・キャンセル済みTaskが残る点をattempt-02で修正し、未完了Taskのみの投影と件数をLogic／Render Testで確認した。WorkerのTypecheck、対象Lint、Build、Render 28件、Logic／Integration 20件、差分検査が成功。対象5 PathだけをWeb Group Branch commit `4bb0145`へ実体化して受け入れる。Previewの承認Titleと構成利用状況の合成値はC30へ差し戻している。
