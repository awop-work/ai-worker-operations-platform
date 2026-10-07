# AWOP-09-19-C19-R8: Repository未登録Mapの初期分析モーダル

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：`requirements/08-maps.md` 13.7、`requirements/09-interface-and-artifacts.md` 14.3
- 対応AC：該当なし（利用者追加指示）
- 依存：AWOP-09-19-C19-R7

## 目的

選択中Repositoryに確定Mapがない場合、アクセスと表示Repository切替時に初期分析をモーダル表示する。

## Write Scope

- src/app/project-maps/project-maps.tsx
- src/app/project-maps/project-maps.module.css
- tests/project-maps/render.integration.test.ts
- tests/project-maps/interaction.integration.test.ts
- requirements/08-maps.md
- requirements/09-interface-and-artifacts.md
- implementation-tasks/09-interface-and-artifacts/
- implementation-tasks/EXECUTION_ORDER.md

## 受け入れ条件

- [x] 初回取得完了後と表示Repository変更後、選択中RepositoryのCURRENT Code Graphがない場合だけ初期分析モーダルを自動表示する。他RepositoryのMapやProject-global Versionで判定しない。
- [x] 読込中・取得失敗・Repository未選択では自動表示しない。古いRepository応答を採用しない。既存下書きと進行中解析の状態を維持する。
- [x] 閉じる、Escape、背景クリックで閉じられ、初期分析ボタンで再表示できる。同じRepositoryの再取得・進捗更新だけでは閉じたモーダルを再表示しない。
- [x] 解析開始・保存・提出・確定を自動実行しない。既存の開始直前確認、Admin認可、最新開始条件と競合検証を維持する。確認Dialogと初期分析Dialogを重ねない。
- [x] focusの移動・循環・復帰、背面の操作抑止と狭い画面のscrollを確認する。
- [x] 通常checkoutへ反映し、型検査・Lint・関係Test・実画面を検証する。利用者の実DraftやRunner登録は変更しない。Commit・Push・PRなし。

## 対象外

API・DB・Runner変更、解析の自動開始、再実行、実データの保存・確定、配布更新、新規依存。

## 実装メモ

既存の初期分析Panelと確認Dialogを使う。確定MapのないRepositoryではPanelをモーダル表示し、通常画面には初期分析Panelを置かず、初期分析ボタンからモーダルを手動表示できる。閉じた状態は現在のRepository選択に限って保持し、別Repositoryを選ぶと再判定する。

## 検証

Repositoryごとの表示条件、dismiss後の再取得、切替時の取得順逆転、role拒否、開始確認、focusとEscape。既存進捗Testを含めて確認する。

## 完了記録

2026-10-06、関連44件・標準Web65件・型検査・対象Lintを確認し受入。通常checkoutへ反映済み。実画面の登録済みRepositoryで非自動表示を確認し、未登録条件・取得順逆転・閉じた状態保持・role拒否・確認Dialog切替・focus・Escape・背景クリックはUI integrationで確認。実データ変更、解析開始、Commit・Push・PRなし。

## 追加指示（2026-10-06）

通常画面の初期分析Panelは不要との指示により常設表示を削除。未登録Repositoryの自動表示は維持し、登録済みRepositoryも初期分析ボタンからだけモーダルを開ける。構成カードは画面幅を使用する。関連45件、型検査、対象Lintを検証。
