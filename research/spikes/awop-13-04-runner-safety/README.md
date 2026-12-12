# AWOP-13-04 Runner安全境界Spike

## 結論

領域05へ引き継ぐ方式は一つに絞る。

**macOSのOS強制sandbox profileをRunner Hostの起動前probeで必須化し、専用Worktree・process group・資源上限・Repository単位のegress allowlistを同じ実行境界へ適用する。probeまたは制限の一つでも成立しないRunnerはImplementation TaskとRepository由来Commandを受領不可にする。**

このSpikeではSeatbeltを使い捨てprobeとして呼び出した。`sandbox-exec`を製品APIとして採用したこと、署名方式または配布方式を承認したことを意味しない。B-06が`OPEN`である間は、署名・notarization・配布経路を確定しない。

## 実行範囲と安全条件

- 合成Repository、合成File、使い捨てWorktree、loopbackを使った限定試験だけを実行した。
- 外部Repository、GitHub、AI Provider、Mail、VPS、Domain、外部egressへ接続していない。
- KeychainへのCredential登録、LaunchAgentの永続登録、証明書操作、notarization、ユーザー設定変更を実行していない。
- Scriptは実行終了時に一時Fixtureと子Processを停止・削除し、出力へSecret、Credential、Token、利用者データ、ローカル絶対Pathを記録しない。

再実行Command:

```sh
npm run build:repository-remaining
node dist/repository-remaining/scripts/spikes/awop-13-04-runner-safety/index.js
```

## 検証結果

実Mac（`darwin`）で、上記Commandを実行した結果は`PASS_WITH_BLOCKERS`だった。

| 境界 | 結果 | Evidenceと制約 |
| --- | --- | --- |
| 信頼済みRepository、専用Worktree | PASS | 合成RepositoryのGit common directoryと基準Branchを照合し、専用Worktree外、path traversal、symlink escape、別Repositoryへの差し替えを拒否した。 |
| 子Processの環境変数 | PASS | 合成allowlistにない環境変数を子Processへ渡さないことを確認した。実Credentialや実利用者環境変数は使っていない。 |
| process group停止 | PASS | `SIGTERM`を無視する合成Processを猶予後に`SIGKILL`でProcess Groupごと停止できた。 |
| CPU・File Descriptor上限 | PASS | `ulimit -t 1`のCPU超過Fixtureが終了し、`ulimit -n 64`を適用できた。Memory、daemon化、実RunnerのProcess Treeは未検証。 |
| 許可外egress | PASS（pre-connect判定） | Repository allowlist外の外部、`localhost`別名、IPv6 loopback、LAN予約帯、link-local、Provider宛先を接続前に拒否した。これはSpike内のpre-connect判定であり、OS-level egress隔離の証明ではない。 |
| 許可先egress | BLOCKER | 合成loopback Serverのbindがホスト実行ポリシーにより拒否された。許可先の実接続を確認できず、外部宛先への代替接続は行わなかった。 |
| macOS OS境界 | BLOCKER | `sandbox-exec`、`security`、`launchctl`、`codesign`、`xcrun`の存在は確認したが、Seatbeltの許可Readと拒否Readの両方をprobeで成立させられなかった。 |
| Keychain、LaunchAgent、署名、notarization | NOT RUN | 永続状態・Credential・証明書・外部送信を作らない制約により未実行。B-06承認前に方式を採用しない。 |

## 採用境界と非採用方式

### 採用する一方式

macOS OS強制sandbox profileを必須probeとするRunner Hostを採用候補とする。Hostは次を一つのfail-closed起動条件として扱う。

1. Project登録とRunner Owner許可が一致したRepositoryだけを受け入れる。
2. Taskごとに専用Worktreeを作り、realpath後のWorktree root外、path traversal、symlink escape、Repository identity不一致を拒否する。
3. AI CLIとRepository由来Commandを同じProcess Groupで起動し、Timeout・Cancel・Lease失効時に猶予後の強制停止まで行う。
4. CPU、File Descriptor、実行時間などの制限probeを起動前に実行し、制限不能なら受領をdisabledにする。
5. Repository由来CommandとAI Providerのegress allowlistを分離し、許可外宛先を接続前に拒否する。OS-level通信制限のprobeを完了できない間はRepository由来Commandを開始しない。

### 非採用

- `HTTP_PROXY`、`HTTPS_PROXY`、DNS設定だけに依存する通信制限。Processが設定を迂回できるため、`AWOP-05-01`の採用方式にしない。
- 独自Sandbox、汎用Policy Engine、未知の第三者Repositoryを安全に実行する仕組み。Spikeの使い捨て判定関数を製品Codeへ移植しない。
- loopback接続だけを許可先egressの実証とみなすこと。今回のhost policyでbindできなかったため、許可先の実接続はRelease blockerのままにする。
- B-06承認前のKeychain登録、LaunchAgent永続登録、Installer、Code Signing、notarization、自動Update、外部配布。

## Release blocker

次を満たすまで、RunnerでImplementation TaskまたはRepository由来Commandを有効化しない。

- OS強制sandbox profileの許可範囲と拒否範囲を、対象macOS版上で再現可能なTestとして確認できること。
- Repository由来Commandの許可先egressを実接続と拒否接続の両方で確認できること。外部Serviceへ接続せずに確認できない場合は、承認されたTest環境と送信範囲を別途定義するまで停止すること。
- 子Process、孫Process、daemon化、IPv4、IPv6、localhost、LAN、link-local、Memory、Timeout、Cancelの制限を確認できること。
- Keychain、LaunchAgent、配布、署名、notarizationの方式をB-06で承認し、承認値を要件・Ticket・Runbookへ反映すること。
- B-08のHeartbeat、OFFLINE、Lease失効、停止猶予を実macOSで実測し、`AWOP-05-09`と`AWOP-05-10`へ反映すること。

警告表示だけで制限未検証のRunnerを通過させない。制限probeの失敗は`disabled`または安全停止として扱う。

## 領域05への引き継ぎ

| 後続Ticket | 引き継ぐ内容 |
| --- | --- |
| `AWOP-05-03` | Runner Device CredentialのKeychain lifecycleを実装する。保存・更新・失効の実験はB-06と実行対象・Data範囲を確認してから行う。 |
| `AWOP-05-04` | LaunchAgent起動とPAUSED復帰を実装する。永続登録とuninstallの実機試験を行い、他UserのRunnerやTaskを起動条件にしない。 |
| `AWOP-05-07` | Repository binding、realpath、専用Worktree、symlink/path traversal、Repository差し替え拒否をDomainと否定Testへ移す。 |
| `AWOP-05-08` | OS sandbox probe、process group、CPU・Memory・実行時間・環境変数・egressの起動前probeを実装し、probe失敗時に受領をdisabledにする。AI ProviderとRepository Commandのallowlistを分離する。 |
| `AWOP-05-09` | SIGTERM猶予、強制停止、Checkpoint、再接続、新Execution、旧Process・旧Execution拒否を接続障害とCancelへ広げる。 |
| `AWOP-05-10` | B-06承認後の配布・署名・notarization・手動再配布を、承認された方式だけで実macOS試験する。自動Updateを先行実装しない。 |

## 再確認

生成物に対して`node --check dist/repository-remaining/scripts/spikes/awop-13-04-runner-safety/index.js`を実行し、Scriptの構文を確認する。併せてScriptとこの文書を目視および機械的な機密パターン検査で確認し、Secret・Credential・Token・利用者データ・絶対Pathを含めないことを確認した。

```sh
npm run build:repository-remaining
node --check dist/repository-remaining/scripts/spikes/awop-13-04-runner-safety/index.js
```

実行結果の全文や一時PathはSummaryへ転載せず、上表の判定と制約だけをEvidenceとして残す。
