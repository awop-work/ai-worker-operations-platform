# AWOP-09-21-C6: 仕様競合の根拠と判断先をHuman Gate画面へ表示する

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/07-conflict-and-gates.md`（07-conflict-and-gates、09-interface-and-artifacts、12-acceptance-scenarios AC-04、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C5
- 所有Repository：`awop-web`

## 目的

仕様競合の根拠と判断先をHuman Gate画面へ表示する。

## Write Scope

- `src/app/human-gates/`
- `src/app/projects/[projectId]/tasks/`
- `tests/human-gates/`

## 対象

- [x] 競合する仕様、Supervisorの推奨案、根拠、影響、Task／Mapへのリンクを判断画面に示す
- [x] 元Requesterの判断とAdminへのエスカレーションを既存の承認操作へ接続する

## 対象外

- 新しいHuman Gate判断種別の追加

## 受け入れ条件

- [x] 仕様変更とHuman Gate対象の真の競合を取り違えない
- [x] 自分に割り当てられた判断と自分が判断待ちの対象だけを適切に示す
- [x] 権限外のGate判断をAPI拒否として扱う

## 検証

- [x] 画面Interactionと権限別表示Test
- [x] 複数Task・Requesterの確認

## 実装メモ

所有Repositoryは`awop-web`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

## Coordinator Review（readiness・2026-09-30）

C5をDONEへ受入。通常Compositionの仕様変更／独立競合／意図不明の振分け、RequesterとAdmin判断、根拠の保存を確認し、Unit15件と専用DB4件が成功した。Webは対応Group Branch上にあり、現在の未追跡差分は既存依存・生成物で、対象Sourceの変更はない。C12-D2はControl Plane所有で本TicketのWeb Scopeと重ならない。新しい判断種別や内部工程の露出は加えず、既存判断画面へ保存済み根拠と判断先を接続する。局所Interaction／権限検証を行い、実接続E2Eは親最終Gateへ集約する。

## Coordinator Review（attempt 1）

completed Report回収。仕様比較カードとTask／構成への導線、局所Test・Build成功を確認した。ただしBrowser projectionに推奨・影響がないため、`currentApproverId`の有無から画面が推奨と影響を合成している。未割当を管理者判断と決め付けたり、保存されていない文をAIの推奨として表示しない。保存済みの判断先・推奨・根拠・影響だけを表示し、不足する公開Projectionの具体的な型と所有PathをReportする。必要なAPI投影は既存ACの不足としてCoordinatorが所有Repositoryへ割り当てる。

既存の利用者指摘も新規表示に反映する。Contract／Request／Version／Impact Map／Node／Requester／Supervisor等の見出しを日本語へ統一し、仕様競合の二重タイトルと補助説明を除く。欠損データ・未割当・Adminの判定を推測しないケースを局所Testにまとめ、C5の既存判断種別を増やさない。IN_PROGRESSを維持する。

## Coordinator Review（attempt 2）

completed Report回収。画面側の推奨・影響の推測と未割当からAdminへの補完は除去された。保存値だけを使う表示と局所29件・Build成功を確認。ただし現行Browser Serializerは推奨・影響・明示されたAdmin判断先を渡さず、このままでは通常APIでACの判断材料を表示できない。既存要件の投影不足だけを子Ticket [C6-D0](./AWOP-09-21-C6-D0-control-conflict-projection.md)へ分離し、その受入後にWeb側の接続をまとめて確認する。IN_PROGRESSを維持する。

## Coordinator Handoff（C6-D0受入後）

C6-D0のSerializerは既存`judgmentTarget`へ保存済み`recommendation`、`basis`、`impact`、`currentApproverRole`（REQUESTER／PROJECT_ADMIN）を追加した。既存Web Parserがこの安全な汎用JSONを保持することを確認し、明示Roleに基づく管理者表示と未割当表示を区別する。保存された推奨・根拠Codeは意味を変えず日本語表示へ対応付け、存在しない判断材料を補わない。既存利用者指摘どおり「版」は「バージョン」、内部英語Codeや不要な二重タイトル・説明を追加しない。実際のSerializer出力に合うRequester／Admin／欠損Fixtureを使い、局所Interaction・権限別表示をまとめて確認する。C12の個人設定SourceとTestに触れず、共有Web Buildの同時実行は避ける。

## Coordinator Review（最終受入・2026-09-30）

保存済みの推奨・根拠・影響とREQUESTER／PROJECT_ADMINの明示Role、未割当・欠損値を推測で補わない表示を実差分で確認。C6-D0のAPI形状に合うFixture、権限拒否・Interactionと関連リンクを確認した。C12と合わせた局所Test54件成功、失敗0・skip0。Typecheck／Test compile／局所Lint成功を確認し、前回成功したBuildを再利用する。実接続E2Eは親最終Gateへ残す。
