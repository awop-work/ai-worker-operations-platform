# Runner Rust 移行 R7 の Worktree 事前検証

対象は移行計画 §7 R4／R7。Runner の基準は `84ab9b8`、Protocol の固定版は `a716dbb4`。既存の移植差分を含む。

- Apple Git 2.54.0 の使い捨てリポジトリで、チェックアウトを伴わないリンク型 Worktree 作成を確認した。この時点では `worktree list` に登録が見えても index と作業ファイルはない。
- 設定を分離した Git ディレクトリで、固定したコミット、元の object store、対象 Worktree 専用の index を使って展開した。旧手順と index のエントリ、通常ファイルの内容と実行権限、symlink、追跡済み属性による CRLF 変換が一致した。元の作業ファイルに変更はなかった。
- 最初の Worker 試行は作成結果不明時の再実行と実行開始を拒否した。実 Git アダプター、再起動後の不完全な Worktree の検出、設定の変更と競合する検証は未了。 [第1試行](20261124T124501Z-rust-r7-runner-system-worktree-port-slot-1-attempt-01.md)
- 事前検証には合成データだけを使用した。実ユーザーのリポジトリ、認証、リモートへの接続は検証対象外。

## 隔離した候補の検証

- macOS 26.6.1／arm64、Rust と Cargo 1.99.1、固定 Protocol で Runner のリポジトリ境界テスト8件が成功した。候補は展開先を先に登録し、設定を分離した Git で展開を完了してから専用 index を公開する。不完全な登録と外部フィルター設定を拒否した。
- 同じ実行機の Rust リソースプローブで、既定値の CPU 超過終了、メモリ上限、実行時間制限を観測した。合成のプロセスを使った確認で、通常サービスの実行許可は後続の検証対象。
- 候補は通常起動を変更していない。実 Task の接続には、Worktree 展開中も Heartbeat と取消しを処理できることを確認する。

## Runner 作業ツリーへの反映

- Worktree アダプターを反映し、10件を受け入れた。展開前の登録、空の index、作業ファイルのない index を拒否した。設定分離後に元の Git 設定が変わった場合と、プロセス再起動後に既存の作業変更を保持する場合も、使い捨てリポジトリで確認した。外部フィルターなど互換を確認できない設定や、展開済みと証明できない旧 Worktree は保留する。 [Worktree 実行記録](20261124T131200Z-rust-r7-runner-system-worktree-port-slot-1-attempt-05.md)
- CLI Task の v1 状態を読む処理と、自動 Artifact の HTTPS 送信部品を受け入れた。判断待ちや不一致の所有者を拒否する。送信に対応する空の 204 を受理し、応答不明や権限失効を送信済みと推定しない。通常起動の認可元と送信元への接続は残る。 [CLI 状態](20261124T130104Z-rust-r7-runner-installed-cli-task-state-slot-2-attempt-02.md) [Artifact 送信](20261124T130647Z-rust-r7-runner-automatic-artifact-send-port-slot-1-attempt-02.md)
- 署名なしのパッケージを作成・検証する `xtask` を Runner に取り込み、合成テスト5件と既存の arm64 試験用 App 1件を受け入れた。 [パッケージ検証](20261124T131219Z-rust-r8-runner-unsigned-packaging-preflight-slot-2-attempt-02.md)
- Git による Worktree 準備をサービスループの外に移した。準備中も Heartbeat を送り、対象 Task の取消しを受信できる。準備後に Session と Lease を再確認し、失効時に Worktree の所有権を発行しない。取消し後の未開始結果を Journal から再送し、同じ Worktree を準備し直さない。反映後のコピーでワークスペースのテスト144件が成功し、3件は既定で除外された。 [Worktree 準備と取消し](20261124T132321Z-rust-r7-runner-worktree-background-boundary-slot-1-attempt-01.md)
- Rust の `status` が既存の登録と Keychain 読み取り境界を使うようになった。未登録、Credential 不在、登録済み、破損状態は模擬 Credential で検証し、余分な引数は候補バイナリで検証した。 [登録状態照会](20261124T132553Z-rust-r8-runner-native-registration-status-slot-1-attempt-01.md)
- `ai-agent status/check/set` を Rust に移し、既存の v1 設定と保存値優先の動作を確認した。保存は原子的に行い、壊れた設定とシンボリックリンク先の上書きを拒否した。模擬 CLI で既存の固定引数と出力の絞り込みを確認した。反映後の Rust ワークスペース試験は148件成功、3件は既定で除外。 [AI エージェント設定](20261124T133128Z-rust-r8-runner-native-agent-settings-slot-1-attempt-01.md)
- Swift Host に Rust を呼び出す試験ビルドを追加した。Runner 作業ツリーで Node／Rust 両方の起動テスト2件と TypeScript 型検査が成功した。Rust 実行ファイルを取り除いた場合は起動を拒否した。 [Swift Host](20261124T133449Z-rust-r8-runner-swift-unsigned-host-slot-1-attempt-01.md)
- 最新の Swift Host と Rust バイナリを、既存の試験用素材から組み立てた arm64 App に入れた。 `xtask` によるステージ作成と照合、CLI シンボリックリンク経由の Rust 呼び出し、合成 TypeScript からの CodeGraph v1 生成が成功した。試験用の未署名 DMG を作成し、`hdiutil verify` がチェックサムを確認した。SHA-256 は `6f9035e11774ac9ba728a0126bbce0f09182f45e0b32d45ef64cb2e67a28f0a6`。

## 通常起動と最終配布の受入

- Control Plane `26d945574c21` は Lease の更新時に現在の Session と HELD 状態を照合する。更新期間は保存済み Lease から算出し、応答は空の 204。固定 Protocol `a716dbb4c079` の Claim 応答には Claim の期限があり、Worktree の準備前後で照合できる Lease の期限をそこからは確認できなかった。通常起動は実 Task を受け付ける Rust TaskHost に未接続。
- 検証機は Apple Silicon の macOS 26.6.1。Rust と Cargo 1.99.1、Swift、Node 24.22.3、TypeScript 6.0.3、固定 Protocol、使い捨て Git と合成 Credential を使用した。最終検証はこの Mac に署名設定を追加して行う。Developer ID Application 証明書と公証プロファイルの準備が必要。通常 CI での配布バンドル検証、署名した DMG の公証、実環境での導入・更新・切戻しは未了。
