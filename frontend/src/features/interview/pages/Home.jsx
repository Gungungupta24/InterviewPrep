import "../style/home.scss"

const Home = () => {
  return (
    <main className="home">
      <section className="interview-builder" aria-labelledby="page-title">
        <header className="page-heading">
          <h1 id="page-title">Create Your Custom <span>Interview Plan</span></h1>
          <p>Let our AI analyze the job requirements and your unique profile to<br className="desktop-break" /> build a winning strategy.</p>
        </header>

        <section className="interview-input-group" aria-label="Interview plan details">
          <div className="job-description">
            <div className="section-heading">
              <label htmlFor="jobDescription"><span className="heading-icon" aria-hidden="true">▣</span> Target Job Description</label>
              <span className="tag required-tag">Required</span>
            </div>
            <textarea
              name="jobDescription"
              id="jobDescription"
              maxLength={5000}
              placeholder={'Paste the full job description here...\ne.g. "Senior Frontend Engineer at Google requires proficiency in React, TypeScript, and large-scale system design..."'}
            />
            <span className="character-count">0 / 5000 chars</span>
          </div>

          <div className="profile-details">
            <div className="section-heading profile-heading">
              <h2><span className="heading-icon" aria-hidden="true">♙</span> Your Profile</h2>
            </div>

            <div className="resume-section">
              <div className="field-heading">
                <label htmlFor="resume">Upload Resume</label>
                <span className="tag results-tag">Best Results</span>
              </div>
              <label className="file-label" htmlFor="resume">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 15v4h14v-4" />
                </svg>
                <span>Click to upload or drag &amp; drop</span>
                <small>PDF or DOCX (Max 5MB)</small>
              </label>
              <input hidden type="file" name="resume" id="resume" accept=".pdf,.doc,.docx" />
            </div>

            <div className="or-divider"><span>OR</span></div>

            <div className="self-description">
              <label htmlFor="selfDescription">Quick Self-Description</label>
              <textarea
                name="selfDescription"
                id="selfDescription"
                placeholder="Briefly describe your experience, key skills, and years of experience if you don't have a resume handy..."
              />
            </div>

            <aside className="info-note">
              <span className="info-icon" aria-hidden="true">i</span>
              <p>Either a <strong>Resume</strong> or a <strong>Self-Description</strong> is required to generate a personalized plan.</p>
            </aside>
          </div>

          <div className="card-footer">
            <p>AI-Powered Strategy Generation <span>·</span> Approx 30s</p>
            <button className="button primary-button" type="button">
              <span aria-hidden="true">★</span> Generate My Interview Strategy
            </button>
          </div>
        </section>

        <footer className="page-footer" aria-label="Additional information">
          <span>Privacy Policy</span>
          <span>Terms of Service</span>
          <span>Help Center</span>
        </footer>
      </section>
    </main>
  )
}

export default Home
