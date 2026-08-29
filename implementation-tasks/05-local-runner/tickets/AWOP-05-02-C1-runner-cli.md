# AWOP-05-02-C1: Runner CLIと安全なCommand Surface

- 状態：READY
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/05-local-runner.md` 8.1
- 対応AC：20.1共通安全確認
- 親チケット：AWOP-05-02
- 依存：AWOP-05-02-C0

## 目的

既存Runner入口へ`register`、`status`、`unregister`を接続し、ServerのPairing判定を重複実装せず安全な入力・出力を提供する。

## Write Scope

- `src/local-runner/main.ts`
- `src/local-runner/cli.ts`
- `tests/unit/awop-05-02-cli.test.ts`

C0のPairing Store／Exchange、C2のServer登録Adapter、Keychain、LaunchAgent、共有Package設定は変更しない。

## 対象

- [ ] Server URLの既存Origin検査を再利用し、3 Commandの引数・終了Code・表示を固定する
- [ ] CLI要求へOwner、Project、Repository Path、AI CLI／Git Credential、Browser Cookieを含めない
- [ ] C0の期限切れ、使用済み、改竄、別Origin、競合失敗をRetryで成功へ変換しない
- [ ] `status`は安全な登録状態、`unregister`は論理失効の契約だけを扱う

## 対象外

- Credential保存／更新／失効、Keychain、LaunchAgent、HTTPS／WSS、Session／Heartbeat／Command

## 受け入れ条件

- [ ] CodeやCredentialの実値をstdout／stderrへEchoしない
- [ ] Client指定のOwner／Runner ID／Project IDを認証根拠にしない
- [ ] Binding結果のない成功、失敗理由からのProject／Resource推測を許可しない

## 検証

- [ ] Unit Test：必須／未知入力、Origin、終了Code、出力安全性
- [ ] C0の成功／失敗契約を使ったCLI Contract Test

## 実装メモ

CLIの最小範囲はADR 0007を参照する。実EndpointのWireは後続Ticketへ委譲する。
