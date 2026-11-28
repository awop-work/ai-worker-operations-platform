use serde_json::Value;
use std::process::Command;

const REPO: &str = "repos/awop-work/ai-worker-operations-platform";
const WORKFLOW: &str = ".github/workflows/deploy-staging.yml";

fn api(path: &str, paginated: bool) -> Result<Value, String> {
    let mut command = Command::new("gh");
    command.arg("api");
    if paginated {
        command.args(["--paginate", "--slurp"]);
    }
    let output = command
        .arg(path)
        .output()
        .map_err(|_| "Cannot run GitHub CLI")?;
    if !output.status.success() {
        return Err("Cannot read Staging artifact or workflow history".into());
    }
    serde_json::from_slice(&output.stdout).map_err(|_| "Invalid GitHub workflow response".into())
}

fn select(
    pages: &Value,
    name: &str,
    mut get_run: impl FnMut(u64) -> Result<Value, String>,
) -> Result<u64, String> {
    let mut candidates = Vec::new();
    for page in pages.as_array().ok_or("Invalid artifact pages")? {
        for artifact in page["artifacts"]
            .as_array()
            .ok_or("Invalid artifact list")?
        {
            if artifact["name"] == name && artifact["expired"] == false {
                let run = &artifact["workflow_run"];
                if run["head_branch"] == "main"
                    && let (Some(id), Some(run_id)) = (artifact["id"].as_u64(), run["id"].as_u64())
                {
                    candidates.push((id, run_id));
                }
            }
        }
    }
    candidates.sort_unstable_by(|a, b| b.cmp(a));
    for (_, id) in candidates {
        let run = get_run(id)?;
        if id > 0
            && run["id"] == id
            && run["path"] == WORKFLOW
            && run["event"] == "workflow_dispatch"
            && run["head_branch"] == "main"
            && run["status"] == "completed"
            && run["conclusion"] == "success"
        {
            return Ok(id);
        }
    }
    Err("No successful, unexpired Rust Staging release matches the main merge tree".into())
}

pub fn run(tree: &str) -> Result<(), String> {
    if !super::release::lower_hex(tree, 40) {
        return Err("Invalid Git tree ID".into());
    }
    let name = format!("awop-rust-tree-{tree}");
    let pages = api(
        &format!("{REPO}/actions/artifacts?name={name}&per_page=100"),
        true,
    )?;
    let id = select(&pages, &name, |id| {
        api(&format!("{REPO}/actions/runs/{id}"), false)
    })?;
    println!("{id}");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn selects_only_the_matching_accepted_staging_run() {
        let marker = |id, name, expired| json!({"id":id,"name":name,"expired":expired,"workflow_run":{"id":id,"head_branch":"main"}});
        let pages = json!([{"artifacts":[marker(8,"other",false),marker(7,"tree",true),marker(6,"tree",false)]},
                            {"artifacts":[marker(5,"tree",false),marker(4,"tree",false)]}]);
        let response = |id| {
            Ok(
                json!({"id":id,"path":if id==6 { "different.yml" } else { WORKFLOW },"head_branch":"main",
            "event":"workflow_dispatch","status":"completed","conclusion":if id==5 {"failure"} else {"success"}}),
            )
        };
        assert_eq!(select(&pages, "tree", response).unwrap(), 4);
        assert!(select(&pages, "absent", |_| unreachable!()).is_err());
        assert!(select(&pages, "tree", |_| Err("history unavailable".into())).is_err());
    }
}
