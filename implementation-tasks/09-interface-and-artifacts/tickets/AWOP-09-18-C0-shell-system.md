# AWOP-09-18-C0: 共通ShellとDesign Tokenの再設計

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 設計方向：[Workspace Redesign](../../../detailed-design/ui/awop-09-18-workspace-redesign.md)
- 依存：AWOP-09-17-C0、AWOP-09-16-R3
- 所有Repository：`awop-web`

## 目的

全画面が使うNavigationと作業面を大胆に組み直し、新しい色・文字・余白の基盤を確立する。

## Write Scope

- `src/app/globals.css`
- `src/app/projects/[projectId]/layout.tsx`
- `src/app/current-user/`
- `src/app/project-switcher/`
- `tests/current-user/`
- `tests/project-switcher/`

## 対象

- [x] 暗いNavigationと明るい本文、明確な文字階層、状態と操作のSemantic Colorを作る
- [x] Project名、主要導線、下端の現在利用者とProject切り替えを新しいShellに収める
- [x] 390pxではNavigationとMenuを再配置し、利用者・Project選択の操作を維持する

## 対象外

- 画面固有のデータ構成、API・認可・Route、Project一覧の追加
- 外部Font・画像・新規Package、装飾だけのAnimation

## 受け入れ条件

- [x] 1440pxで現在Project、現在位置、主要導線、利用者メニューが数秒で識別でき、本文を狭い中央列に閉じ込めない
- [x] 長いProject名と利用者名でも破綻せず、メニューからProject候補を選べる
- [x] 390pxでNavigation開閉、利用者メニュー、Project候補、Escape／Focus復帰が機能し横溢れしない
- [x] Contrast、Focus、Touch対象、Reduced Motion、Loading／Error表示を退行させない

## 検証

- [x] 対象Test、Typecheck、Lint、Build、`git diff --check`
- [x] CoordinatorのChrome 1440px／768px／390px実表示と操作確認

## 受入Evidence

Worker attempt-01 のTypecheck、Lint、全Test、Current User／Project Switcher／Navigationの対象Test、Buildが成功。CoordinatorがChromeで3幅の表示を確認し、Project切り替え、390pxのNavigation・利用者Menu・候補の開閉、EscapeによるFocus復帰を操作確認した。390pxのDocument幅はViewportを超えなかった。Reduced Motionは既存のMedia Queryと対象操作で退行を確認していない。

## 開始条件

依存TicketはDONE。仕様・WebのGroup Branchは`coordination/awop-09-18-workspace-redesign`、Web Baseは`c2c40ac`。C1／C3／C4のDispatchはC0受入後とする。
