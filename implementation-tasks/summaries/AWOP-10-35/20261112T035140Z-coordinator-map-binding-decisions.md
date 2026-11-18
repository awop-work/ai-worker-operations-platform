# Map初期解析の対象判定

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 局所変更と検証完了
- Execution Repository: control-plane
- Updated At: 2026-11-12T03:51:40Z

## 変更

初期解析の候補について、現在のProject・Repository・Map・Commitと一致するか、Runner Bindingが許可されているかをそれぞれの判定として整理した。比較順と未紐付け・取消済みの扱いは維持した。

Repository不在は既に明示的な結果で返すため、生成元がなくなった旧エラーコードの判定を除去した。実際のRepository不在は従来どおり403、予期しない例外は503として扱う。旧コードを模した例外を注入した場合も、アクセス拒否として誤認しない。

## 検証

対象Unit 23件、製品・テストの型検査、対象Lint、`git diff --check`が成功。検証した4ファイルと反映後の内容は一致した。実DBとBrowserを用いた横断確認は最終検証に残る。Commit、Pushは行っていない。
