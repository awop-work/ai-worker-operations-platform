# AWOP-09-19-C19-R7: 基準構成下書きの操作改善と環境設定除外

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：`requirements/08-maps.md` 13.7～13.9、`requirements/09-interface-and-artifacts.md` 14.3
- 対応AC：該当なし（利用者追加指示）
- 依存：AWOP-09-19-C19-R6

## 目的

基準構成の下書きを、環境設定ファイルを含めず、簡潔な入力と管理者の一操作で確定できるようにする。

## 受け入れ条件

- [x] 「解析の関連付け」の意味を説明し、通常操作に不要な内部ID表示を主要編集画面から外す。
- [x] 任意の監査メモ入力を外し、説明ラベルを「説明」とする。サーバーの操作・本人・時刻・変更前後の記録は保持する。
- [x] 新しいGeneric初期解析は任意階層の.envと.env.*をファイル一覧、解析範囲、Draft Nodeから除外する。内容は読み取らず、秘密値をTestに使わない。
- [x] 既存Draftはサーバー所有の保存・提出・確定処理で.env関連metadataを除外する。通常ファイルの構造変更は拒否し、過去のHistoryは保持する。
- [x] 表示する0始まりのVersionを1始まりにする。内部の更新検知番号・Protocol・Package versionは変更しない。既に1始まりの正式契約番号はずらさない。
- [x] 管理者本人が作成したDRAFTでは編集内容保存→提出→確定を一つの確定操作で行う。Memberは提出まで、Viewerは変更不可。途中の競合・失敗時に後続操作を行わず、実際の最新状態を再取得する。
- [x] 通常チェックアウト・ローカル画面へ反映し、Runner配布候補も準備する。Apple公証送信と配布・インストール更新は候補完成後に具体的対象を明示して許可を得る。

## Write Scope

- requirements/08-maps.md
- requirements/09-interface-and-artifacts.md
- implementation-tasks/09-interface-and-artifacts/
- implementation-tasks/EXECUTION_ORDER.md

## 子Ticket

- AWOP-09-19-C19-R7-W: Web表示・入力・操作と拒否／復帰Test。
- AWOP-09-19-C19-R7-R: Generic Git解析の.env除外と実Git Test。
- AWOP-09-19-C19-R7-C: 既存下書きのサーバー所有除外と永続化／構造保護Test。

## 対象外

環境設定の実値の読取、過去履歴削除、勝手な解析再実行、権限緩和、内部Version移行、Commit・Push・PR。

## 実装方針

既存の初期解析Group作業ツリーへ追加依頼を集約する。管理者の一操作は既存APIを順に利用し、保存・提出の応答が持つ最新Versionを次の操作へ渡す。既存Draftの除外は入力の構造不変検証後にサーバーが適用する。新しい依存は追加しない。

## 完了記録

2026-10-06に実装・通常checkoutへの反映と受入を完了。Web関連73件、Dashboard37件、専用PostgreSQL24件が成功。Runner 0.1.38は全Unit734件成功・既存1件skip、実Gitを含む対象7件成功、署名・Apple公証・公式配布物検証が成功。ダウンロード、installed service、Applications Appを同版へ更新し、接続・Codex AVAILABLEを確認。既存Draftは通常の保存操作で.env metadataを除外し、DRAFTと履歴を維持。Commit・Push・PRなし。
