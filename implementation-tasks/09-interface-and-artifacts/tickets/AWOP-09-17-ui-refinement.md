# AWOP-09-17: 利用画面の視覚的な整理

- 状態：DONE
- 優先度：P1
- 見積もり：12人日（追加要望・親Ticket）
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 依存：AWOP-09-13、AWOP-09-14、AWOP-09-15、AWOP-09-16-R3
- 所有Repository：`awop-web`

## 目的

既存の利用画面で重要な状態と次の操作が自然に見つかるよう、全画面に共通する文字階層、余白、面の使い方を整える。

## 対象

- [x] 共通Shell、概要、Task、承認、設定、Requestなど現行画面の視覚階層を整える
- [x] 内容量の多い状態と空の状態、Desktopと390pxの双方で読みやすくする

## 対象外

- API、認可、データ契約、Task状態、判断規則、画面遷移の変更
- 外部Font・画像・新規UI Packageの導入、情報の削除、未実装機能の追加

## 受け入れ条件

- [x] 主要画面で見出し、主情報、補助情報、操作の優先順が一貫し、細い罫線と同じ強さの小文字が連続する印象を解消する
- [x] 概要・Task・承認・設定・Requestで、内容の多寡に応じた余白と空状態を実画面で確認できる
- [x] 1440pxと390pxで横溢れがなく、可読性、Keyboard／Focus、Reduced Motion、状態表示と既存操作を保つ
- [x] 変更した画面の対象Test、Typecheck、Lint、Buildが通り、CoordinatorがChromeで実表示を確認する

## 子TicketとGate

- AWOP-09-17-C0：共通Shellと視覚基盤。先に受入する。
- AWOP-09-17-C1：概要・Task。C0に依存する。
- AWOP-09-17-C2：承認・設定・Requestなど。C0に依存する。C1とのWrite Scopeは非重複とする。

`ui-ux-pro-max`のローカル検索結果と保存済みConsole v7は設計の参考とし、既存仕様・利用者の指示・実画面を優先する。成果の視覚的な受入は子の完了後に統合Snapshotで行う。

## 最終受入

C0・C1・C2はすべてDONE。Web Group Branch `coordination/awop-09-17-ui-refinement` の受入Commitは `aec9e62`、`9c41338`、`c2c40ac`。Workerの対象Test、Typecheck、Lint、Buildを確認し、CoordinatorがサンプルProjectの内容あり／空状態をChromeの1440pxと390pxで確認した。C1の初回Chrome確認で空状態が過大だったため同一Ticketで修正・再確認した。統合差分は既存画面のComponent・CSSと対象Render Testだけで、API・認可・Package・Routeは変更していない。構造レビューでは追加の抽象化・Feature Flag・責務越境は見つからず、`git diff 417ad1a..HEAD --check`は成功、Web作業ツリーはclean。
