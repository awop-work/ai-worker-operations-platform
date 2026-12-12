# AWOP-09-18 Workspace Redesign

## 方向

AWOPを「次の判断と実行状況を読む作業台」として組み直す。暗い石墨色のNavigationと、温かい明色の本文を明確に分ける。見出しには十分な大きさと余白を使い、通常の本文は読みやすいsystem font、ID・Version・時刻だけを等幅で扱う。色は操作の優先度と状態に割り当て、飾りの数値・Chart・Iconは置かない。面で囲むのは入力、選択、警告など境界が必要な箇所に限り、通常の情報は配置と文字の階層で整理する。

業務用Productに適した明確な階層と段階的な詳細表示を採用する。`ui-ux-pro-max`のProduct検索で得た「Productivity Tool／Flat Design＋Micro-interactions／Drill-Down」の方向と、実画面で確認した小文字・細い罫線・入れ子の面の問題を踏まえる。Landing Page向けのHero／Conversion構成、外部Font、Scroll animationは採用しない。

## 画面構成

### 共通Shell

- DesktopはProject名、4つの主要導線、現在利用者を縦に分けたNavigation。利用者領域は下端に残し、そのMenu内からProjectを切り替える。独立したProject一覧は復活させない。
- 本文は広い作業面として使い、狭い中央カラムへ全情報を押し込まない。ページ見出し、現在の状態、主要操作を最初の画面内で識別できるようにする。
- 390pxではNavigationを折りたたみ、本文は一列へ再配置する。MenuとProject候補は画面幅内で開き、元のFocusへ戻れる。

### 概要・Task Board

- 概要の最上段に、実データに基づく「あなたの対応」と次の操作を置く。続いてTaskの状態別の状況とRunner／Mapを、異なる情報階層として配置する。
- Task一覧は単なる同形カードの連続から、状態を起点に走査できるBoardへ再構成する。Desktopでは状態別のまとまりと主情報・担当・次の操作を並べ、390pxでは同じ内容を縦の一覧へ並べ替える。Statusの色だけで意味を伝えない。
- 空状態は見出しと短い理由・必要な導線だけを残してコンパクトにする。内容ありの状態はTask名、状態、担当、待機理由、再開条件などの必要情報を隠さない。

### Task Detailとコメント

- 最上段にTaskのタイトル、状態、工程、次の操作者をまとめる。本文は「進行と待機」「Runner・Gate」「成果物・検証」「コメント」の順に読めるよう再配置する。Desktopでは本文とContextを分け、390pxでは文脈が途切れない一列にする。
- 必須の依存、競合、Map、Artifact、Evidence、Validationを到達可能に保つ。空の節を巨大な面として積み上げず、状態に応じた短い表示へ変える。
- コメントの投稿者、時刻、内容、入力、エラー、再試行をTaskの文脈に置く。業務状態とコメントの境界は変えない。

### 承認・Request

- 承認は対象を選ぶ一覧、判断材料、実際の判断操作の順を明確にし、操作時に対象と根拠を見失わない構成にする。権限と状態に応じたDisabled理由を残す。
- Requestは質問・回答の流れと契約版・承認を別の領域として読み分けられるようにする。未取得、確認中、承認待ち、エラーの違いを維持する。

### 設定・入口

- 設定は長い一枚の説明から、カテゴリを起点に探せる構成へ変える。Git初期値、権限、Repository／AI、Runner、導入手順を残し、各値の取得状態と安全上の説明を保持する。
- Project入口の参加先なし・取得失敗・再試行を共通の視覚言語に合わせる。

## 守る契約

- [requirements/09-interface-and-artifacts.md](../../requirements/09-interface-and-artifacts.md) 14.1〜14.2の情報・操作を保持する。API、認可、Task状態、判断規則、Project切り替えの実動作、Routeは変えない。
- 同じ実データを新しい順序と密度で表示する。擬似KPI、進捗百分率、未定義の集計やダミーActionを作らない。
- Semantic HTML、見出し順、Keyboard、Focus、44px程度のTouch対象、4.5:1の通常Text contrast、Reduced Motion、Loading／Empty／Error／Disabledを保つ。
- 1440px、768px、390pxで配置を確認する。長いProject名、Task名、ID、User入力、空のProject、待機中Task、承認待ち、取得失敗を代表例とする。
- `awop-web`内の既存React／CSS／Tailwindを使う。外部Font、画像、Animation Package、新しいUI Kitは導入しない。
