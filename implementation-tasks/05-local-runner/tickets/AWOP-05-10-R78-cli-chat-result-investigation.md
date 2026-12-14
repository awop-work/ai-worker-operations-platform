# AWOP-05-10-R78: CLI新規chatの送信結果未確認の調査

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：requirements/03-request-contract.md、requirements/05-local-runner.md
- 依存：なし
- 所有Repository：spec

## 調査の終了（2026-12-14）

利用者の判断により、10月8日の送信失敗は原因未確定のまま追加調査を終了した。当時のサーバー記録の取得や再送は行わない。以下の調査継続の記述は終了前の経緯として残す。

[10月8日の調査](../../../research/investigations/runner-cli-chat-result-investigation-20261008.md#coordinator継続調査)で、開始応答の検証を通過する前に止まったと分かっている。保存されたHTTP 200と後日の接続拒否は、どちらも対象の送信と対応付けられない。調査資料に対象の送信を特定できるサーバー記録がなく、当時の到達・受理を判定できない。

現行Runner `9e82198` の `crates/awop-runner/src/runtime/conversation_cli.rs` は開始要求と応答検査を区別し、模擬通信の3試験が成功した。[第2フェーズの保存結果照合](../../17-phase-2/tickets/AWOP-17-01-C4.md)では現行版の動作を扱う。

## 目的

利用者が実行した新規chatでSUBMITTINGの後に送信結果未確認となった原因を、Installed Runner・通常Checkout・保持Worktreeの実コードとローカル記録で特定する。実メッセージを再送せず、送信前／会話作成API／応答検査／結果pollを区別する。

## Write Scope

- research/investigations/runner-cli-chat-result-investigation-20261008.md

## Coordinator受入記録（調査継続へ訂正）

attempt-01の実Reportと文書Scopeを確認して回収。Installed／通常Checkout／Worktree差分、開始応答検証までの失敗境界、HTTP本文codeとCLI generic catchによる診断消失、未取得の具体的記録と最小改善Scopeが記載されている。追加の対象限定READ ONLY DB照合ではProjectあり、Commandなし、現在派生規則によるRequest／Messageなし。調査成果の受入は製品修正完了や当時のHTTP根因確定を意味しない。再送・AI起動・秘密値表示・DB変更はしていない。

## 原因特定の継続

利用者の訂正により、失敗境界の整理のみでDONEにした判断を取り消す。現在の登録先loopbackはIPv4／IPv6ともECONNREFUSED、開発サーバーのペインはshellへ戻っている。対象MembershipはACTIVE PROJECT_ADMIN、Runner BindingはACTIVE、登録Owner一致。Sessionのheartbeatは停止している。当時の送信との時系列一致は未確認であり、現在の接続失敗だけで当時の根因と断定しない。開始APIの保持表示・ローカル稼働記録を再送なしで照合する。

## 調査Context

対象Projectはc671f658-3148-45f6-808b-33c2dc49acc8、idempotency keyはcli-chat-ca07f1d6-f16f-4b38-9149-0e58bf77d3cc。利用者の出力にはSUBMITTINGだけがありREQUEST_CREATEDはない。実Installed moduleはUserのAWOP Runner current app Resources/app/dist/src/runtime/runner-cli-chat.jsで、startConversationとREQUEST_CREATEDに対応している。通常CheckoutのRunnerも新規chatへ対応するが、Tooling runner Worktreeのrunner-cli-chat.tsはまだrequest-id必須の旧版であり、それだけの成功を実Installed版の証明としない。

読取り対象はInstalledの当該CLI／transport／local bridge、通常Runnerのsrc/runtime/runner-cli-chat.ts・runner-cli-bridge.ts・src/transport/conversation-transport-http.ts、通常Control Planeのconversation/start Route・route-support.ts・request-cli-conversation.ts・request-plan-control.ts、関連する型と局所Test。最新Source／Protocol差分を勝手に同期しない。ローカル設定は接続先がlocalか外部かと状態fieldだけを確認し、認証情報を読取り・表示しない。外部API接続、CLI再送、実AI起動、Service再起動・Session操作、DB変更、Product Source編集、Commit／Pushは行わない。

## 対象

- [x] 実Installedの送信経路と各generic catchの範囲を特定し、既知の通信／認証／応答不整合／非current Sessionが同じ表示になる条件を列挙する
- [x] HTTP非成功応答の既知codeが保持されるか、CLI／bridgeで消えるかを照合する。秘密値・Raw Logを使わず既知stage／codeだけで証明する
- [x] Sourceから確定できる事実と、当該送信のHTTP status／server受入記録が必要な未確定事項を分ける。新規chatにREQUEST_CREATEDが出なかった境界を特定する
- [x] 製品変更が必要なら最小Repository／Path／局所回帰ケースをReportする。実送信なしの既存Testまたはread-only再現だけを使う

## 受け入れ条件

- [x] 確定した失敗境界・根因または不足する具体的記録・最小修正ScopeがReportへ記載される
- [x] Source参照・Installed／通常／Worktree差分の区別とdiff checkが確認でき、再送や秘密値表示をしていない
- [ ] [原因特定の継続](#原因特定の継続)に従い、当時の送信記録と照合して失敗原因を特定する（2026-12-14に追加調査を終了。原因未確定）

## 検証

- [x] 参照整合、必要な安全な局所再現、git diff --check
