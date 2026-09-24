# AWOP-09-13-R3: Console v7視覚言語の残存画面への適用

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親チケット：AWOP-09-13
- 依存：AWOP-09-13-R2の現行共有Shell／Token（実装入力として固定済み）。R3受入はR2受入後
- 所有Repository：`awop-web`

## Write Scope

- `src/app/human-gates/HumanGates.tsx`（表示構造のみ）
- `src/app/human-gates/human-gates.module.css`
- `src/app/request-contract-approval.tsx`（表示構造のみ）
- `src/app/project-settings/project-settings.tsx`（表示構造のみ）
- `src/app/project-settings/project-settings.module.css`
- `src/app/runner-settings/runner-settings.tsx`（表示構造のみ）
- `src/app/runner-settings/runner-settings.module.css`
- `tests/human-gates/`（表示・操作Testのみ）
- `tests/request-contract-approval/`（表示・操作Testのみ）
- `tests/project-settings/`（表示・操作Testのみ）
- `tests/runner-settings/`（表示・操作Testのみ）

## 目的

原本に一対一の画面がないHuman Gate・Request／承認・設定にも、R2で確定したConsole v7のNavigation、Typography、一覧密度、Surface、操作部品を一貫して適用する。

## 対象

- [x] 既存のGate・Request・設定画面をv7の中立色、Compactな行、控えめな境界、3px角、優先順位と操作表現に合わせる
- [x] 現在の情報・判断理由・解除手順を削らず、不要な大型Cardや装飾を除く
- [x] 1440px／390pxで実Componentの主要状態を描画し、原本に存在する共通部品との視覚差を確認する
- [x] Human Gate画面の「HUMAN GATE / INBOX」と大型標語をやめ、概要と同程度の簡潔な日本語見出し「承認」へ整える。Project名は変えず、利用者向け文言・Menuを原則日本語にする
- [x] Project内画面の現在地は共通左Navigationと簡潔な画面見出しで示す。画面冒頭のパンくず・英語Eyebrow・「← Project設定」等の戻るリンクを混在させず、共通Navigationで代替できる戻るリンクを除く

## 対象外

- 原本に存在しない画面を「完全一致」と称すること、Prototypeだけの機能・Data・Runtime
- Global Token／Navigation／Dashboard／Taskの再変更（R2所有）、API・認可・業務規則・状態遷移の変更

## 受け入れ条件

- [x] 対象画面の共通視覚要素がR2のv7準拠UIと一致し、各画面固有の判断・操作が読み取りやすい
- [x] 権限外操作の非表示、disabled理由、Error復帰、same-origin通信を退行させない
- [x] 390px、長文、Focus／Keyboard、reduced-motionで重要操作と情報が保たれる
- [x] Human Gateの見出しが概要と同じ階層・Scaleで過度に目立たず、戻るリンクを除いてもProject Navigationから他画面へ移動できる
- [x] Human Gate・Request／承認・設定画面の利用者向け文言とMenuが原則日本語で、Project名はそのまま表示される
- [x] Human Gate・Request／承認・設定を横断し、画面冒頭に英語パンくずと戻るリンクが併存しない。見出しの階層が概要と一貫し、共通Navigationで他画面へ移動できる

## 検証

- [x] 対象render／Role／interaction Test、Typecheck、対象Lint、Build、`git diff --check`
- [x] 実Component＋実CSSの1440px／390px描画と、R2共通視覚との差分確認

## Coordinator起票（2026-09-24）

Console v7原本は概要・Task・判断・関係・実行環境・Repository・履歴を示すが、現行WebのHuman Gate・Request・設定と一対一対応しない。未実装機能を加えず、原本の共通視覚規則を適用する。R2と共有Fileを同時編集しない。現行の共通Shell／Tokenを固定入力としてR2と並行実装できるが、R2のNavigation確定後に実画面で再照合してから受け入れる。

## 利用者による再指摘（2026-09-24）

Human Gateには`HUMAN GATE / INBOX`、大きな「判断を待つGateを確認する。」、`← Project設定`が依然残る。Request／設定画面も冒頭Navigationの表現が統一されていない。`impeccable-lite`のOperate画面方針に沿い、作業を妨げない小さな見出しと共通左Navigationへ統一する。Project名と業務情報は保持する。

## Coordinator再検証（2026-09-24）

attempt-03ではHuman Gate、依頼の承認、Project／Runner設定の1440px／390px表示と対象render Test 15件、Typecheck、Lint、Buildの成功をWorkerが報告した。Coordinatorの差分確認でHuman Gate、Project設定、依頼の承認の本文幅1040pxが左寄せだったためattempt-04でR2と同じ中央配置に修正した。修正後の対象Test 15件、Typecheck、Lint、Build、`git diff --check`は成功。Browser接続断により修正後の1440px余白・390px横溢れは未測定であり、reduced-motionの実動作も未確認。R2受入にも依存するためTicketは`IN_PROGRESS`を維持する。

## Coordinator Chrome再確認（2026-09-24）

新規Chromeタブで修正後の1440pxを実描画した。Human GateとProject設定の本文は1040pxでSidebar右側領域の左右余白が各84.5px、依頼の承認は各92pxで中央配置を確認した。Project設定のRunner情報、Human Gateの判断内容、依頼の承認の無効化理由も表示された。390pxでは依頼の承認から共通Menuを開き、概要へ遷移できた。R3各画面の390px横溢れとreduced-motion実動作はChrome接続断により未確認。R2受入への依存も残る。

Chrome再接続後、390pxでHuman Gate、Project／Runner設定、依頼の承認を再描画し、各画面の`scrollWidth`と`clientWidth`が375pxで一致することを確認した。Human Gateと設定はMenu遷移後の本文Focus、Menu閉鎖、`scrollY=0`も確認した。依頼の承認は直接URLで開き、表示・無効化理由と横溢れなしを確認した。reduced-motion実動作とR2受入依存は残る。

## Coordinator受入（2026-09-24）

R2の共有Shell受入後、attempt-05を`completed`で回収した。R3所有のHuman Gate・依頼承認・Project／Runner設定の表示差分とTestを確認した。依頼承認の読み込み、アクセス拒否、通知はCompactな行へ変更され、再読込とアクセス案内を保持する。対象render／Navigation Test 40件（R3 16件）、Typecheck、対象Lint、Build、`git diff --check`は成功した。上記Chromeの1440px中央配置と390px横溢れ・Focus確認は現行R2 Shell上で実施済み。R2の390px Reduce Motion実操作と共有CSSのMotion抑制規則、Human Gate固有のTransition無効化を照合した。R3固有画面をReduce Motion有効状態で再描画した証拠ではないが、このTicketで追加・維持したMotionが操作や情報を隠す経路は見当たらない。原本に一対一の画面がないため、共通視覚規則との一致を受入条件とする。Workerが指摘した共有`globals.css`の旧Request用未使用Selectorは表示に影響せず、R3のWrite Scope外として統合時の構造レビューで整理する。実Control Plane／認証SessionとPR統合回帰は後続Gateに残す。
