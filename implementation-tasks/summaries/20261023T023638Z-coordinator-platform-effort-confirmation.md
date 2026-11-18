# 共通CLIの推論強度確認

## 修正理由

推論強度の選択が低確信度であるだけで、範囲・担当・役割・変更リスク・外部前提を確認済みの作業も割り当てられなかった。推論強度は成果物の受入とは異なる選択であるため、Jevの正常な現在評価に対してCoordinatorが根拠付きで同じ強度以上を明示確定する経路を追加した。

## 変更

共通基盤の専用Branch fix/effort-confirmation-20261023で、CLI、Host、Routing、回帰Test、README、Coordinator手順の6ファイルを変更した。既存差分を保持し、Commitは行っていない。

- task confirm-effortで現在の評価ID・Task改訂・入力Hashを照合し、選択強度と根拠を評価履歴へ別に記録。
- Jevの元のchoice／confidenceは変更しない。割当にはCoordinatorによる強度確定と元評価IDを記録する。
- 強度引下げ、古い／別の評価、API／通信／Helper／Protocolの失敗、役割／リスクの未確定、Jev無効モードを拒否。
- 推論強度／役割／リスクの再評価、Task改訂・retryで確認を失効。担当・Scope・依存・権限・他の評価・成果物受入のGateは維持。
- 自動的な閾値引下げ、Jev停止、API設定変更、セッション／Helper再起動は行っていない。

## 検証

現行コードで、推論強度の確認が割当へ反映されず失敗することを先に再現。修正後は8つの確認経路Testを含むRust全137件が成功し、Clippy全target・警告error扱いとFormat確認も成功。専用WezTerm muxが必要な実端末Test1件は未実行。

既存作業ツリーと検証用コピーのSourceを照合し、今回の6ファイルだけを反映。反映後の6ファイルは検証済みコピーとbyte一致し、実際の共通CLIのoffline Buildも成功した。

## 運用確認

AWOP-10-35-C1改訂6で、元のJev選択mediumとその確信度を保持したまま、Coordinatorのhigh選択を記録。共通CLIからWorkerへ割り当てられ、今回の通常／Release依存準備修正が実行された。実装Reportの採否は別途、実差分・検証・独立レビュー・各受入条件で判断する。
