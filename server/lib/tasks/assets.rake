namespace :css do
  task :build do
    sh "pnpm", "run", "build:css"
  end
end

Rake::Task["assets:precompile"].enhance([ "css:build" ])
