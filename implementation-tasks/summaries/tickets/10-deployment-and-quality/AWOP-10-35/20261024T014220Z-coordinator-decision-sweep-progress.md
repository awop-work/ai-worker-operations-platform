# AWOP-10-35 条件分岐・状態判断の横断整理（途中記録）

## 目的と状態

利用者の追加指示に従い、署名検証の引用箇所に限定せず、登録5リポジトリの複雑な条件、重複判断、暗黙の状態を調査・修正している。挙動維持を前提とし、単一値の形式検査、明示された同一性比較、必要な安全証明は、長さだけで削除しない。全体は未完了。

手書きTypeScript等1,803ファイルとSwift・shell35ファイルから、調査候補3,854レコードを抽出した。構文検出数は欠陥数ではない。同一行の別式はレコード単位で保持する。追加でCI設定の条件も確認対象にしている。

## 反映・検証済みの局所修正

- ProtocolのRequest Intake：共通のRequest状態とContext3固有の受付条件を分け、DraftのProject／Repository／Evidence参照を順序付きの検証へ整理した。strict build、既存26件（失敗・skipとも0）が成功。Coordinatorは検証済み提案とのAST一致、21件の同値比較との対応、公開宣言と最終入力を確認した。最終ソースSHA-256は`2687034d7830776600860966d65bbd3fa487378b0296caa0f286250d2724a1f7`。
- ProtocolのCode Graph：解析済みファイル・端点への結合を既存Snapshot内の不変条件へまとめ、relation／referenceの値域検査を分離した。既存テストを補強し、変更前後とも7件成功、skip0。Coordinatorの追加96入力比較も一致した。公開宣言36ファイルと公開入口の生成JS4ファイルは変更前後で同一。最終ソースSHA-256は`443d13b76d9599f11a22640e7d55cdaecaa4adbed18d69511a85857f11766e51`。

両Workerは指定保存先の書込制限のみを理由に`partial`を報告した。Coordinatorが完全な台帳を保存先へコピーし、実ソース・台帳のhashを確認した。局所コードの検証成功と、共通CLIの正式受入状態を区別し、`partial`を`completed`へ書き換えていない。

## 調査と残作業

Web／Protocol／仕様Toolingの393レコードは、欠けていた52件の理由をCoordinatorが補い、104修正対象／289維持へ照合した。元レビュー報告の`partial`は履歴として保持する。Control Plane Workflow463件、Runner Runtime233件も台帳へ保存・照合済み。

Control Plane認証・HTTP300件、Task／Request633件、Runner Security／Recovery397件のレビューが完了した。報告された修正対象と追加のテスト補助コード指摘を、独立した実装単位として扱う。これらは調査結果であり、実装済みとはしていない。

Protocolの4つのエラーメッセージ選択は、既存owner内のswitchへの変更案を一時コピーで検証した。strict build、既存28件、225件の変更前後比較、公開宣言一致を確認し、Workerへ割り当てた。Decision Answer／初期解析Claimも一時コピーで整理案を検証し、既存50件、Answer46件・Claim21件の同値比較が成功した。Claimは既存のArray／Date入力面とReflect読取順も維持する。これらの提案を、登録ソースへの反映済みとは扱わない。

残りの主な作業は、Control Plane永続化の調査完了、進行中のSupport／Test／Native調査、各調査で確定した修正、修正後のリポジトリ別最終検証である。既存のClass／中継除去／署名修正とNode更新を保持し、今回の構造整理へ別の仕様変更を混ぜない。

## 共通基盤の直接修正

既に許可された停止条件の調査で、1タスクを渡す入力と「分割全体」を尋ねる質問文の不一致を確認した。`ticket-decomposition.instructions`のみを単一タスクの責務・依存境界を問う文へ変更した。選択肢、他の質問、閾値、安全条件、Protocol2、認証経路は変更していない。

隔離コピーで既存137テスト成功。実WezTerm専用の任意テスト1件は未実行。最初のsandbox内テストでは模擬HTTPポートが許可されず6件失敗したが、承認済みの再実行で全件成功した。検証コピーとの32ファイル一致を確認して反映した。隔離ビルドの基準パスによる初回配置ミスを修正し、全スロット停止中に公式のHelper更新を実施した。セッションID、タスク、過去評価、子ターミナルは保持した。

質問の単位に関する参考資料は[TypeSafe Choice](https://docs.typesafe.ai/primitives/choice)と[State](https://docs.typesafe.ai/concepts/state)。評価成功をコードの受入と同一視せず、条件ごとの証拠とCoordinatorの判断を別に保持する。

Commit／Push／投稿／Merge／Deploy／署名公証／外部設定変更は行っていない。Hosted CIや実Guest等の未実行項目を、局所成功から推定していない。
